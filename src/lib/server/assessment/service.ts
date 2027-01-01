import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';
import { deadline, scoreAnswers, validateAnswers, type Answer } from './rules';
import { assignmentAccess } from './access';
import {
	effectivePassThreshold,
	evaluateFeedbackRelease,
	evaluateMazeEligibility,
	isWithinAvailabilityWindow,
	resolveChapterConfig,
	retryCooldownRemainingMs,
	type AttemptRecord,
	type FeedbackPolicyEvaluation
} from './progression';

type Transaction = Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];

export interface AttemptFeedbackItem {
	questionId: string;
	prompt: string;
	selectedOptionId: string | null;
	selectedLabel: string | null;
	selectedText: string | null;
	isCorrect: boolean | null;
	correctOption: { id: string; label: string; text: string } | null;
	errorExplanation: string | null;
	workedSolution: string | null;
}

export interface AttemptChapterContext {
	chapterId: string;
	chapterTitle: string;
	stage: 'foundation' | 'maze';
	passThresholdPct: number;
	passed: boolean;
	mazeUnlocked: boolean;
	mazeReason: string;
}

export interface ChapterStageSummary {
	available: boolean;
	configId: string | null;
	scope: 'classroom' | 'canonical' | null;
	availabilityOpen: boolean;
	availabilityReason: string | null;
	feedbackReleasePolicy: s.FeedbackReleasePolicy | null;
	foundation: {
		assessmentId: string;
		title: string;
		version: number;
		timeLimitMinutes: number | null;
		passThresholdPct: number;
		maxAttempts: number | null;
		attemptsUsed: number;
		activeAttemptId: string | null;
		latestFinalizedAttemptId: string | null;
		bestScorePct: number | null;
		passed: boolean;
		cooldownMinutesRemaining: number;
		canStartOrResume: boolean;
		blockReason: string | null;
	} | null;
	maze: {
		assessmentId: string;
		title: string;
		version: number;
		timeLimitMinutes: number | null;
		maxAttempts: number | null;
		attemptsUsed: number;
		activeAttemptId: string | null;
		latestFinalizedAttemptId: string | null;
		bestScorePct: number | null;
		unlocked: boolean;
		unlockReason: string;
		canStartOrResume: boolean;
		blockReason: string | null;
	} | null;
}

async function activeStudentClassroomIds(tx: Transaction, studentId: string) {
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
	return memberships.map((r) => r.id);
}

async function studentAttemptsWithClassroom(
	tx: Transaction,
	studentId: string,
	assessmentIds: string[]
): Promise<AttemptRecord[]> {
	if (!assessmentIds.length) return [];
	const rows = await tx
		.select({
			id: s.assessmentAttempts.id,
			assessmentId: s.assessmentAttempts.assessmentId,
			assignmentId: s.assessmentAttempts.assignmentId,
			assessmentVersion: s.assessmentAttempts.assessmentVersion,
			status: s.assessmentAttempts.status,
			scorePct: s.assessmentAttempts.scorePct,
			submittedAt: s.assessmentAttempts.submittedAt,
			gradedAt: s.assessmentAttempts.gradedAt,
			questionSnapshotJson: s.assessmentAttempts.questionSnapshotJson,
			assignmentClassroomId: s.assessmentAssignments.classroomId
		})
		.from(s.assessmentAttempts)
		.leftJoin(
			s.assessmentAssignments,
			eq(s.assessmentAssignments.id, s.assessmentAttempts.assignmentId)
		)
		.where(
			and(
				eq(s.assessmentAttempts.studentId, studentId),
				inArray(s.assessmentAttempts.assessmentId, assessmentIds)
			)
		)
		.orderBy(desc(s.assessmentAttempts.attemptNumber));
	return rows;
}

async function loadChapterConfigInTx(
	tx: Transaction,
	studentId: string,
	chapterId: string,
	curriculumId: string | null
) {
	const classroomIds = await activeStudentClassroomIds(tx, studentId);
	const configs = await tx
		.select()
		.from(s.chapterAssessmentConfigs)
		.where(
			and(
				eq(s.chapterAssessmentConfigs.chapterId, chapterId),
				eq(s.chapterAssessmentConfigs.publicationStatus, 'published'),
				classroomIds.length
					? or(
							isNull(s.chapterAssessmentConfigs.classroomId),
							inArray(s.chapterAssessmentConfigs.classroomId, classroomIds)
						)
					: isNull(s.chapterAssessmentConfigs.classroomId)
			)
		);
	return {
		classroomIds,
		config: resolveChapterConfig(configs, classroomIds, curriculumId)
	};
}

/**
 * Enforces Maze unlock eligibility server-side whenever a student attempts to start,
 * resume, save, or submit an assessment that is configured as a Maze stage for a chapter.
 */
async function enforceMazeGateForAssessment(
	tx: Transaction,
	studentId: string,
	assessmentId: string,
	classroomIds: string[],
	explicitConfigId?: string | null
) {
	const configs = await tx
		.select()
		.from(s.chapterAssessmentConfigs)
		.where(
			and(
				eq(s.chapterAssessmentConfigs.mazeAssessmentId, assessmentId),
				eq(s.chapterAssessmentConfigs.publicationStatus, 'published'),
				classroomIds.length
					? or(
							isNull(s.chapterAssessmentConfigs.classroomId),
							inArray(s.chapterAssessmentConfigs.classroomId, classroomIds)
						)
					: isNull(s.chapterAssessmentConfigs.classroomId)
			)
		);
	if (!configs.length) return;

	const targetConfig =
		(explicitConfigId ? configs.find((c) => c.id === explicitConfigId) : null) ??
		configs.find((c) => c.classroomId !== null && classroomIds.includes(c.classroomId)) ??
		configs.find((c) => c.classroomId === null) ??
		configs[0];

	const [foundationAssessment] = await tx
		.select({ passThresholdPct: s.assessments.passThresholdPct })
		.from(s.assessments)
		.where(eq(s.assessments.id, targetConfig.foundationAssessmentId));

	const foundationAttempts = await studentAttemptsWithClassroom(tx, studentId, [
		targetConfig.foundationAssessmentId
	]);
	const eligibility = evaluateMazeEligibility(
		targetConfig,
		foundationAssessment?.passThresholdPct ?? '70.00',
		foundationAttempts
	);
	if (!eligibility.unlocked) {
		error(403, eligibility.reason);
	}
}

async function authorizedAssignment(tx: Transaction, studentId: string, assignmentId: string) {
	const [row] = await tx
		.select({ assignment: s.assessmentAssignments, assessment: s.assessments })
		.from(s.assessmentAssignments)
		.innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAssignments.assessmentId))
		.where(eq(s.assessmentAssignments.id, assignmentId));
	if (!row || row.assessment.status !== 'published') error(404, 'Assessment not found.');
	const classroomIds = await activeStudentClassroomIds(tx, studentId);
	if (!assignmentAccess(studentId, row.assignment, row.assessment, classroomIds))
		error(404, 'Assessment not found.');
	if (
		row.assignment.status !== 'open' ||
		(row.assignment.availableFrom && row.assignment.availableFrom > new Date())
	)
		error(403, 'This assessment is not open.');
	return { ...row, classroomIds };
}

async function authorizedChapterAttempt(
	tx: Transaction,
	studentId: string,
	attempt: typeof s.assessmentAttempts.$inferSelect
) {
	const snap = attempt.questionSnapshotJson;
	const chapterConfigId =
		snap && typeof snap.chapterConfigId === 'string' ? snap.chapterConfigId : null;
	if (!chapterConfigId) error(404, 'Attempt not found.');

	const classroomIds = await activeStudentClassroomIds(tx, studentId);
	const [config] = await tx
		.select()
		.from(s.chapterAssessmentConfigs)
		.where(
			and(
				eq(s.chapterAssessmentConfigs.id, chapterConfigId),
				eq(s.chapterAssessmentConfigs.publicationStatus, 'published')
			)
		);
	if (!config) error(404, 'Chapter assessment configuration not found.');
	if (config.classroomId !== null && !classroomIds.includes(config.classroomId))
		error(404, 'Assessment not found.');

	const [assessment] = await tx
		.select()
		.from(s.assessments)
		.where(
			and(eq(s.assessments.id, attempt.assessmentId), eq(s.assessments.status, 'published'))
		);
	if (!assessment) error(404, 'Assessment not found.');
	if (
		assessment.sourceScope === 'teacher' &&
		(!assessment.classroomId || !classroomIds.includes(assessment.classroomId))
	)
		error(404, 'Assessment not found.');

	const windowCheck = isWithinAvailabilityWindow(config.availableFrom, config.availableUntil);
	if (!windowCheck.open) error(403, windowCheck.reason ?? 'This assessment is not open.');

	if (attempt.assessmentId === config.mazeAssessmentId) {
		await enforceMazeGateForAssessment(tx, studentId, assessment.id, classroomIds, config.id);
	}

	return {
		assessment,
		config,
		dueAt: config.availableUntil,
		classroomIds
	};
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

export async function getChapterProgression(
	studentId: string,
	chapterId: string,
	curriculumId: string | null
): Promise<ChapterStageSummary> {
	return db().transaction(async (tx) => {
		const { classroomIds, config } = await loadChapterConfigInTx(
			tx,
			studentId,
			chapterId,
			curriculumId
		);
		if (!config) {
			return {
				available: false,
				configId: null,
				scope: null,
				availabilityOpen: false,
				availabilityReason: null,
				feedbackReleasePolicy: null,
				foundation: null,
				maze: null
			};
		}

		const [foundationAssessment, mazeAssessment] = await Promise.all([
			tx
				.select()
				.from(s.assessments)
				.where(
					and(
						eq(s.assessments.id, config.foundationAssessmentId),
						eq(s.assessments.status, 'published')
					)
				)
				.then((rows) => rows[0] ?? null),
			tx
				.select()
				.from(s.assessments)
				.where(
					and(eq(s.assessments.id, config.mazeAssessmentId), eq(s.assessments.status, 'published'))
				)
				.then((rows) => rows[0] ?? null)
		]);

		const canSeeAssessment = (a: typeof s.assessments.$inferSelect | null) =>
			Boolean(
				a &&
					(a.sourceScope === 'canonical' ||
						(a.classroomId !== null && classroomIds.includes(a.classroomId)))
			);

		if (!foundationAssessment || !mazeAssessment || !canSeeAssessment(foundationAssessment) || !canSeeAssessment(mazeAssessment)) {
			return {
				available: false,
				configId: config.id,
				scope: config.classroomId ? 'classroom' : 'canonical',
				availabilityOpen: false,
				availabilityReason:
					'Chapter assessments are configured but not yet published by your teacher.',
				feedbackReleasePolicy: config.feedbackReleasePolicy,
				foundation: null,
				maze: null
			};
		}

		const now = new Date();
		const windowCheck = isWithinAvailabilityWindow(
			config.availableFrom,
			config.availableUntil,
			now
		);
		const allAttempts = await studentAttemptsWithClassroom(tx, studentId, [
			foundationAssessment.id,
			mazeAssessment.id
		]);
		const foundationAttempts = allAttempts.filter((a) => a.assessmentId === foundationAssessment.id);
		const mazeAttempts = allAttempts.filter((a) => a.assessmentId === mazeAssessment.id);

		const mazeEligibility = evaluateMazeEligibility(
			config,
			foundationAssessment.passThresholdPct,
			foundationAttempts
		);

		const activeFoundation = foundationAttempts.find((a) => a.status === 'in_progress') ?? null;
		const latestFinalizedFoundation =
			foundationAttempts.find((a) => a.status === 'submitted' || a.status === 'graded') ?? null;
		const effectiveMaxFoundation = config.maxFoundationAttempts ?? foundationAssessment.maxAttempts;
		const cooldownMs = retryCooldownRemainingMs(
			foundationAttempts,
			config.retryCooldownMinutes,
			now
		);
		const cooldownMinutesRemaining = Math.ceil(cooldownMs / 60_000);

		let foundationBlockReason: string | null = null;
		if (!windowCheck.open) {
			foundationBlockReason = windowCheck.reason;
		} else if (!activeFoundation) {
			if (effectiveMaxFoundation !== null && foundationAttempts.length >= effectiveMaxFoundation) {
				foundationBlockReason = 'You have used all available Foundation attempts.';
			} else if (cooldownMs > 0) {
				foundationBlockReason = `Please wait ${cooldownMinutesRemaining} minute${cooldownMinutesRemaining === 1 ? '' : 's'} before retrying Foundation.`;
			}
		}

		const activeMaze = mazeAttempts.find((a) => a.status === 'in_progress') ?? null;
		const latestFinalizedMaze =
			mazeAttempts.find((a) => a.status === 'submitted' || a.status === 'graded') ?? null;
		let mazeBestScore: number | null = null;
		for (const att of mazeAttempts) {
			if ((att.status === 'submitted' || att.status === 'graded') && att.scorePct !== null) {
				const parsed = Number(att.scorePct);
				if (Number.isFinite(parsed) && (mazeBestScore === null || parsed > mazeBestScore)) {
					mazeBestScore = parsed;
				}
			}
		}

		let mazeBlockReason: string | null = null;
		if (!mazeEligibility.unlocked) {
			mazeBlockReason = mazeEligibility.reason;
		} else if (!windowCheck.open) {
			mazeBlockReason = windowCheck.reason;
		} else if (!activeMaze && mazeAssessment.maxAttempts !== null && mazeAttempts.length >= mazeAssessment.maxAttempts) {
			mazeBlockReason = 'You have used all available Maze attempts.';
		}

		return {
			available: true,
			configId: config.id,
			scope: config.classroomId ? 'classroom' : 'canonical',
			availabilityOpen: windowCheck.open,
			availabilityReason: windowCheck.reason,
			feedbackReleasePolicy: config.feedbackReleasePolicy,
			foundation: {
				assessmentId: foundationAssessment.id,
				title: foundationAssessment.title,
				version: config.foundationAssessmentVersion,
				timeLimitMinutes: foundationAssessment.timeLimitMinutes,
				passThresholdPct: mazeEligibility.effectivePassThresholdPct,
				maxAttempts: effectiveMaxFoundation,
				attemptsUsed: foundationAttempts.length,
				activeAttemptId: activeFoundation?.id ?? null,
				latestFinalizedAttemptId: latestFinalizedFoundation?.id ?? null,
				bestScorePct: mazeEligibility.bestScorePct,
				passed: mazeEligibility.unlocked,
				cooldownMinutesRemaining,
				canStartOrResume: foundationBlockReason === null,
				blockReason: foundationBlockReason
			},
			maze: {
				assessmentId: mazeAssessment.id,
				title: mazeAssessment.title,
				version: config.mazeAssessmentVersion,
				timeLimitMinutes: mazeAssessment.timeLimitMinutes,
				maxAttempts: mazeAssessment.maxAttempts,
				attemptsUsed: mazeAttempts.length,
				activeAttemptId: activeMaze?.id ?? null,
				latestFinalizedAttemptId: latestFinalizedMaze?.id ?? null,
				bestScorePct: mazeBestScore,
				unlocked: mazeEligibility.unlocked,
				unlockReason: mazeEligibility.reason,
				canStartOrResume: mazeBlockReason === null,
				blockReason: mazeBlockReason
			}
		};
	});
}

export async function startChapterStageAttempt(
	studentId: string,
	chapterId: string,
	curriculumId: string | null,
	stage: 'foundation' | 'maze'
) {
	return db().transaction(async (tx) => {
		await tx
			.select({ id: s.users.id })
			.from(s.users)
			.where(eq(s.users.id, studentId))
			.for('update');

		const { classroomIds, config } = await loadChapterConfigInTx(
			tx,
			studentId,
			chapterId,
			curriculumId
		);
		if (!config) error(404, 'No published chapter assessment configuration found.');

		const now = new Date();
		const windowCheck = isWithinAvailabilityWindow(
			config.availableFrom,
			config.availableUntil,
			now
		);
		if (!windowCheck.open) error(403, windowCheck.reason ?? 'This chapter assessment is not open.');

		const targetAssessmentId =
			stage === 'foundation' ? config.foundationAssessmentId : config.mazeAssessmentId;
		const [assessment] = await tx
			.select()
			.from(s.assessments)
			.where(and(eq(s.assessments.id, targetAssessmentId), eq(s.assessments.status, 'published')));
		if (
			!assessment ||
			(assessment.sourceScope === 'teacher' &&
				(!assessment.classroomId || !classroomIds.includes(assessment.classroomId)))
		)
			error(404, 'This chapter assessment is not published.');

		const [foundationAssessment] =
			stage === 'maze'
				? await tx
						.select({ passThresholdPct: s.assessments.passThresholdPct })
						.from(s.assessments)
						.where(eq(s.assessments.id, config.foundationAssessmentId))
				: [assessment];

		if (stage === 'maze') {
			const foundationAttempts = await studentAttemptsWithClassroom(tx, studentId, [
				config.foundationAssessmentId
			]);
			const eligibility = evaluateMazeEligibility(
				config,
				foundationAssessment?.passThresholdPct ?? '70.00',
				foundationAttempts
			);
			if (!eligibility.unlocked) error(403, eligibility.reason);
		}

		const attempts = await studentAttemptsWithClassroom(tx, studentId, [assessment.id]);
		const active = attempts.find((a) => a.status === 'in_progress');
		if (active) return active.id;

		if (stage === 'foundation') {
			const effectiveMax = config.maxFoundationAttempts ?? assessment.maxAttempts;
			if (effectiveMax !== null && attempts.length >= effectiveMax) {
				error(403, 'You have used all available Foundation attempts.');
			}
			const cooldownMs = retryCooldownRemainingMs(attempts, config.retryCooldownMinutes, now);
			if (cooldownMs > 0) {
				const mins = Math.ceil(cooldownMs / 60_000);
				error(
					403,
					`Please wait ${mins} minute${mins === 1 ? '' : 's'} before starting another Foundation attempt.`
				);
			}
		} else if (assessment.maxAttempts !== null && attempts.length >= assessment.maxAttempts) {
			error(403, 'You have used all available Maze attempts.');
		}

		await bank(tx, assessment.id);

		const maxAttemptNumber = attempts.length
			? Math.max(...attempts.map((_, i) => attempts.length - i))
			: 0;
		const existingAttemptNumbers = await tx
			.select({ attemptNumber: s.assessmentAttempts.attemptNumber })
			.from(s.assessmentAttempts)
			.where(
				and(
					eq(s.assessmentAttempts.studentId, studentId),
					eq(s.assessmentAttempts.assessmentId, assessment.id)
				)
			)
			.orderBy(desc(s.assessmentAttempts.attemptNumber))
			.limit(1);

		const [created] = await tx
			.insert(s.assessmentAttempts)
			.values({
				studentId,
				assessmentId: assessment.id,
				assignmentId: null,
				attemptNumber: (existingAttemptNumbers[0]?.attemptNumber ?? maxAttemptNumber) + 1,
				assessmentVersion: assessment.version,
				questionSnapshotJson: {
					chapterConfigId: config.id,
					chapterId,
					stage,
					classroomId: config.classroomId
				}
			})
			.returning({ id: s.assessmentAttempts.id });

		return created.id;
	});
}

export async function startAttempt(studentId: string, assignmentId: string) {
	return db().transaction(async (tx) => {
		// Serializes attempt creation for a student, even across multiple server instances.
		await tx
			.select({ id: s.users.id })
			.from(s.users)
			.where(eq(s.users.id, studentId))
			.for('update');
		const { assignment, assessment, classroomIds } = await authorizedAssignment(
			tx,
			studentId,
			assignmentId
		);
		if (assignment.dueAt && assignment.dueAt <= new Date()) error(403, 'The deadline has passed.');
		await enforceMazeGateForAssessment(tx, studentId, assessment.id, classroomIds);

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
				attemptNumber: (attempts[0]?.attemptNumber ?? 0) + 1,
				assessmentVersion: assessment.version
			})
			.returning({ id: s.assessmentAttempts.id });
		return created.id;
	});
}

async function resolveFinalizedFeedback(
	tx: Transaction,
	studentId: string,
	attempt: typeof s.assessmentAttempts.$inferSelect
): Promise<{
	title: string;
	feedbackPolicy: FeedbackPolicyEvaluation;
	feedback: AttemptFeedbackItem[];
	chapterContext: AttemptChapterContext | null;
}> {
	const [assessment] = await tx
		.select()
		.from(s.assessments)
		.where(eq(s.assessments.id, attempt.assessmentId));
	const title = assessment?.title ?? 'Assessment results';

	const snap = attempt.questionSnapshotJson;
	const explicitConfigId =
		snap && typeof snap.chapterConfigId === 'string' ? snap.chapterConfigId : null;
	const classroomIds = await activeStudentClassroomIds(tx, studentId);

	let config: typeof s.chapterAssessmentConfigs.$inferSelect | null = null;
	if (explicitConfigId) {
		const [found] = await tx
			.select()
			.from(s.chapterAssessmentConfigs)
			.where(eq(s.chapterAssessmentConfigs.id, explicitConfigId));
		config = found ?? null;
	} else {
		const matchingConfigs = await tx
			.select()
			.from(s.chapterAssessmentConfigs)
			.where(
				and(
					eq(s.chapterAssessmentConfigs.publicationStatus, 'published'),
					or(
						eq(s.chapterAssessmentConfigs.foundationAssessmentId, attempt.assessmentId),
						eq(s.chapterAssessmentConfigs.mazeAssessmentId, attempt.assessmentId)
					)
				)
			);
		config =
			matchingConfigs.find((c) => c.classroomId !== null && classroomIds.includes(c.classroomId)) ??
			matchingConfigs.find((c) => c.classroomId === null) ??
			null;
	}

	let assignmentDueAt: Date | null = null;
	if (attempt.assignmentId) {
		const [assignment] = await tx
			.select({ dueAt: s.assessmentAssignments.dueAt })
			.from(s.assessmentAssignments)
			.where(eq(s.assessmentAssignments.id, attempt.assignmentId));
		assignmentDueAt = assignment?.dueAt ?? null;
	}

	const policy: s.FeedbackReleasePolicy = config?.feedbackReleasePolicy ?? 'never_keys';
	const dueAt = assignmentDueAt ?? config?.availableUntil ?? null;
	const feedbackPolicy = evaluateFeedbackRelease(policy, attempt.status, dueAt, new Date());

	let chapterContext: AttemptChapterContext | null = null;
	if (config) {
		const [chapter] = await tx
			.select({ id: s.chapters.id, title: s.chapters.title })
			.from(s.chapters)
			.where(eq(s.chapters.id, config.chapterId));
		const stage: 'foundation' | 'maze' =
			attempt.assessmentId === config.mazeAssessmentId ? 'maze' : 'foundation';
		const [foundationAssessment] = await tx
			.select({ passThresholdPct: s.assessments.passThresholdPct })
			.from(s.assessments)
			.where(eq(s.assessments.id, config.foundationAssessmentId));
		const foundationAttempts = await studentAttemptsWithClassroom(tx, studentId, [
			config.foundationAssessmentId
		]);
		const eligibility = evaluateMazeEligibility(
			config,
			foundationAssessment?.passThresholdPct ?? '70.00',
			foundationAttempts
		);
		const threshold = effectivePassThreshold(
			config.passThresholdPct,
			assessment?.passThresholdPct ?? '70.00'
		);
		const scoreNum = attempt.scorePct !== null ? Number(attempt.scorePct) : null;
		chapterContext = {
			chapterId: config.chapterId,
			chapterTitle: chapter?.title ?? 'Chapter',
			stage,
			passThresholdPct: threshold,
			passed: scoreNum !== null && Math.round(scoreNum * 100) >= Math.round(threshold * 100),
			mazeUnlocked: eligibility.unlocked,
			mazeReason: eligibility.reason
		};
	}

	const questions = await tx
		.select()
		.from(s.assessmentQuestions)
		.where(eq(s.assessmentQuestions.assessmentId, attempt.assessmentId))
		.orderBy(s.assessmentQuestions.sortOrder);

	if (!questions.length) {
		return { title, feedbackPolicy, feedback: [], chapterContext };
	}

	const [options, responses] = await Promise.all([
		tx
			.select()
			.from(s.answerOptions)
			.where(
				inArray(
					s.answerOptions.questionId,
					questions.map((q) => q.id)
				)
			)
			.orderBy(s.answerOptions.sortOrder),
		tx
			.select()
			.from(s.studentResponses)
			.where(eq(s.studentResponses.attemptId, attempt.id))
	]);

	const feedback: AttemptFeedbackItem[] = questions.map((q) => {
		const qOptions = options.filter((o) => o.questionId === q.id);
		const response = responses.find((r) => r.questionId === q.id);
		const selectedId = response?.selectedOptionIdsJson[0] ?? null;
		const selectedOpt = qOptions.find((o) => o.id === selectedId) ?? null;
		const correctOpt = qOptions.find((o) => o.isCorrect) ?? null;

		const isCorrect = feedbackPolicy.canRevealItemFeedback
			? (response?.isCorrect ?? false)
			: null;

		let errorExplanation: string | null = null;
		if (feedbackPolicy.canRevealItemFeedback) {
			if (selectedOpt?.feedbackMarkdown) {
				errorExplanation = selectedOpt.feedbackMarkdown;
			} else if (isCorrect === false) {
				errorExplanation = selectedOpt
					? 'This option does not match the required conditions for this problem. Review the worked solution below to compare each step.'
					: 'No option was selected for this question. Review the worked solution below.';
			}
		}

		return {
			questionId: q.id,
			prompt: q.promptMarkdown,
			selectedOptionId: selectedId,
			selectedLabel: selectedOpt?.label ?? null,
			selectedText: selectedOpt?.optionMarkdown ?? null,
			isCorrect,
			correctOption:
				feedbackPolicy.canRevealKeys && correctOpt
					? { id: correctOpt.id, label: correctOpt.label, text: correctOpt.optionMarkdown }
					: null,
			errorExplanation,
			workedSolution: feedbackPolicy.canRevealWorkedSolutions ? (q.solutionMarkdown ?? null) : null
		};
	});

	return { title, feedbackPolicy, feedback, chapterContext };
}

export async function getAttempt(studentId: string, id: string) {
	return db().transaction(async (tx) => {
		const [attempt] = await tx
			.select()
			.from(s.assessmentAttempts)
			.where(and(eq(s.assessmentAttempts.id, id), eq(s.assessmentAttempts.studentId, studentId)));
		if (!attempt) error(404, 'Attempt not found.');

		if (attempt.status !== 'in_progress') {
			const finalized = await resolveFinalizedFeedback(tx, studentId, attempt);
			return {
				id,
				status: attempt.status,
				score: attempt.scorePct,
				title: finalized.title,
				endsAt: null,
				serverNow: new Date(),
				questions: [],
				answers: [],
				feedbackPolicy: finalized.feedbackPolicy,
				feedback: finalized.feedback,
				chapterContext: finalized.chapterContext
			};
		}

		let assessment: typeof s.assessments.$inferSelect;
		let dueAt: Date | null;
		if (attempt.assignmentId) {
			const auth = await authorizedAssignment(tx, studentId, attempt.assignmentId);
			await enforceMazeGateForAssessment(tx, studentId, auth.assessment.id, auth.classroomIds);
			assessment = auth.assessment;
			dueAt = auth.assignment.dueAt;
		} else {
			const auth = await authorizedChapterAttempt(tx, studentId, attempt);
			assessment = auth.assessment;
			dueAt = auth.dueAt;
		}

		const questions = await bank(tx, assessment.id);
		const saved = await tx
			.select()
			.from(s.studentResponses)
			.where(eq(s.studentResponses.attemptId, id));

		// Governance: never expose answer keys, feedbackMarkdown, or solutionMarkdown in active attempts.
		return {
			id,
			status: attempt.status,
			score: null,
			title: assessment.title,
			serverNow: new Date(),
			endsAt: deadline(attempt.startedAt, assessment.timeLimitMinutes, dueAt),
			questions: questions.map((q) => ({
				id: q.id,
				prompt: q.promptMarkdown,
				options: q.options.map((o) => ({ id: o.id, label: o.label, text: o.optionMarkdown }))
			})),
			answers: saved.map((a) => ({
				questionId: a.questionId,
				optionId: a.selectedOptionIdsJson[0] ?? null
			})),
			feedbackPolicy: null,
			feedback: [] as AttemptFeedbackItem[],
			chapterContext: null as AttemptChapterContext | null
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
		if (!attempt) error(404, 'Attempt not found.');
		if (attempt.status !== 'in_progress') {
			if (submit && ['submitted', 'graded'].includes(attempt.status))
				return { status: attempt.status, score: attempt.scorePct };
			error(409, 'This attempt is no longer active.');
		}

		let assessment: typeof s.assessments.$inferSelect;
		let dueAt: Date | null;
		if (attempt.assignmentId) {
			const auth = await authorizedAssignment(tx, studentId, attempt.assignmentId);
			await enforceMazeGateForAssessment(tx, studentId, auth.assessment.id, auth.classroomIds);
			assessment = auth.assessment;
			dueAt = auth.assignment.dueAt;
		} else {
			const auth = await authorizedChapterAttempt(tx, studentId, attempt);
			assessment = auth.assessment;
			dueAt = auth.dueAt;
		}

		const endsAt = deadline(attempt.startedAt, assessment.timeLimitMinutes, dueAt);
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
