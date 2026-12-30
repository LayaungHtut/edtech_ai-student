import { and, eq, inArray, desc } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';
import { deadline, scoreAnswers, validateAnswers, type Answer } from './rules';
import { assignmentAccess } from './access';
type Transaction = Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];

async function authorizedAssignment(tx: Transaction, studentId: string, assignmentId: string) {
	const [row] = await tx
		.select({ assignment: s.assessmentAssignments, assessment: s.assessments })
		.from(s.assessmentAssignments)
		.innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAssignments.assessmentId))
		.where(eq(s.assessmentAssignments.id, assignmentId));
	if (!row || row.assessment.status !== 'published') error(404, 'Assessment not found.');
	const memberships = await tx
		.select({ id: s.classrooms.id })
		.from(s.classroomMemberships)
		.innerJoin(s.classrooms, eq(s.classrooms.id, s.classroomMemberships.classroomId))
		.where(
			and(
				eq(s.classroomMemberships.userId, studentId),
				eq(s.classroomMemberships.role, 'student'),
				eq(s.classroomMemberships.status, 'active'),
				eq(s.classrooms.status, 'active')
			)
		);
	if (
		!assignmentAccess(
			studentId,
			row.assignment,
			row.assessment,
			memberships.map((r) => r.id)
		)
	)
		error(404, 'Assessment not found.');
	if (
		row.assignment.status !== 'open' ||
		(row.assignment.availableFrom && row.assignment.availableFrom > new Date())
	)
		error(403, 'This assessment is not open.');
	return row;
}
async function bank(tx: Transaction, assessmentId: string) {
	const questions = await tx
		.select()
		.from(s.assessmentQuestions)
		.where(eq(s.assessmentQuestions.assessmentId, assessmentId))
		.orderBy(s.assessmentQuestions.sortOrder);
	if (
		!questions.length ||
		questions.length > 300 ||
		questions.some(
			(q) => q.status !== 'published' || !['mcq_single', 'true_false'].includes(q.questionType)
		)
	)
		error(409, 'This assessment is not ready for single-answer questions. Contact your teacher.');
	const options = await tx
		.select()
		.from(s.answerOptions)
		.where(
			inArray(
				s.answerOptions.questionId,
				questions.map((q) => q.id)
			)
		)
		.orderBy(s.answerOptions.sortOrder);
	const result = questions.map((q) => ({
		...q,
		options: options.filter((o) => o.questionId === q.id)
	}));
	try {
		scoreAnswers(result, []);
	} catch {
		error(409, 'This assessment needs an answer-key review. Contact your teacher.');
	}
	return result;
}
export async function startAttempt(studentId: string, assignmentId: string) {
	return db().transaction(async (tx) => {
		// Serializes attempt creation for a student, even across multiple server instances.
		await tx
			.select({ id: s.users.id })
			.from(s.users)
			.where(eq(s.users.id, studentId))
			.for('update');
		const { assignment, assessment } = await authorizedAssignment(tx, studentId, assignmentId);
		if (assignment.dueAt && assignment.dueAt <= new Date()) error(403, 'The deadline has passed.');
		const attempts = await tx
			.select()
			.from(s.assessmentAttempts)
			.where(
				and(
					eq(s.assessmentAttempts.studentId, studentId),
					eq(s.assessmentAttempts.assessmentId, assessment.id)
				)
			)
			.orderBy(desc(s.assessmentAttempts.attemptNumber));
		const active = attempts.find(
			(a) => a.status === 'in_progress' && a.assignmentId === assignmentId
		);
		if (active) return active.id;
		if (assessment.maxAttempts !== null && attempts.length >= assessment.maxAttempts)
			error(403, 'You have used all available attempts.');
		await bank(tx, assessment.id);
		const [created] = await tx
			.insert(s.assessmentAttempts)
			.values({
				studentId,
				assessmentId: assessment.id,
				assignmentId,
				attemptNumber: (attempts[0]?.attemptNumber ?? 0) + 1
			})
			.returning({ id: s.assessmentAttempts.id });
		return created.id;
	});
}
export async function getAttempt(studentId: string, id: string) {
	return db().transaction(async (tx) => {
		const [attempt] = await tx
			.select()
			.from(s.assessmentAttempts)
			.where(and(eq(s.assessmentAttempts.id, id), eq(s.assessmentAttempts.studentId, studentId)));
		if (!attempt || !attempt.assignmentId) error(404, 'Attempt not found.');
		if (attempt.status !== 'in_progress')
			return {
				id,
				status: attempt.status,
				score: attempt.scorePct,
				title: 'Assessment results',
				endsAt: null,
				serverNow: new Date(),
				questions: [],
				answers: []
			};
		const { assignment, assessment } = await authorizedAssignment(
			tx,
			studentId,
			attempt.assignmentId
		);
		const questions = await bank(tx, assessment.id);
		const saved = await tx
			.select()
			.from(s.studentResponses)
			.where(eq(s.studentResponses.attemptId, id));
		return {
			id,
			status: attempt.status,
			score: null,
			title: assessment.title,
			serverNow: new Date(),
			endsAt: deadline(attempt.startedAt, assessment.timeLimitMinutes, assignment.dueAt),
			questions: questions.map((q) => ({
				id: q.id,
				prompt: q.promptMarkdown,
				options: q.options.map((o) => ({ id: o.id, label: o.label, text: o.optionMarkdown }))
			})),
			answers: saved.map((a) => ({
				questionId: a.questionId,
				optionId: a.selectedOptionIdsJson[0] ?? null
			}))
		};
	});
}
export async function writeAttempt(
	studentId: string,
	id: string,
	answers: Answer[],
	submit: boolean
) {
	return db().transaction(async (tx) => {
		const [attempt] = await tx
			.select()
			.from(s.assessmentAttempts)
			.where(and(eq(s.assessmentAttempts.id, id), eq(s.assessmentAttempts.studentId, studentId)))
			.for('update');
		if (!attempt || !attempt.assignmentId) error(404, 'Attempt not found.');
		if (attempt.status !== 'in_progress') {
			if (submit && ['submitted', 'graded'].includes(attempt.status))
				return { status: attempt.status, score: attempt.scorePct };
			error(409, 'This attempt is no longer active.');
		}
		const { assignment, assessment } = await authorizedAssignment(
			tx,
			studentId,
			attempt.assignmentId
		);
		const endsAt = deadline(attempt.startedAt, assessment.timeLimitMinutes, assignment.dueAt);
		const expired = endsAt !== null && endsAt <= new Date();
		if (expired && !submit) error(409, 'Time has ended. Submit your previously saved answers.');
		const questions = await bank(tx, assessment.id);
		let accepted = answers;
		if (expired) {
			const saved = await tx
				.select()
				.from(s.studentResponses)
				.where(eq(s.studentResponses.attemptId, id));
			accepted = saved.map((a) => ({
				questionId: a.questionId,
				optionId: a.selectedOptionIdsJson[0] ?? null
			}));
		}
		try {
			validateAnswers(questions, accepted);
		} catch {
			error(400, 'Invalid question or answer selection.');
		}
		await tx.delete(s.studentResponses).where(eq(s.studentResponses.attemptId, id));
		if (!submit) {
			if (accepted.length)
				await tx.insert(s.studentResponses).values(
					accepted.map((a) => ({
						attemptId: id,
						questionId: a.questionId,
						selectedOptionIdsJson: a.optionId ? [a.optionId] : []
					}))
				);
			return { status: 'in_progress', score: null };
		}
		const result = scoreAnswers(questions, accepted);
		await tx
			.insert(s.studentResponses)
			.values(result.responses.map((r) => ({ ...r, attemptId: id })));
		await tx
			.update(s.assessmentAttempts)
			.set({
				status: 'graded',
				scoreRaw: result.scoreRaw,
				scoreMax: result.scoreMax,
				scorePct: result.scorePct,
				submittedAt: new Date(),
				gradedAt: new Date()
			})
			.where(eq(s.assessmentAttempts.id, id));
		await tx.insert(s.learningActivityEvents).values({
			userId: studentId,
			eventType: 'assessment_submit',
			metadataJson: { attemptId: id, assessmentId: assessment.id, expired }
		});
		return { status: 'graded', score: result.scorePct };
	});
}
