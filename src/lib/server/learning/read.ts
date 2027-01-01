import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';

export async function enrolledClassrooms(studentId: string) {
	return db()
		.select({
			id: s.classrooms.id,
			name: s.classrooms.name,
			curriculumId: s.classrooms.curriculumId,
			subjectId: s.classrooms.subjectId,
			academicLevelId: s.classrooms.academicLevelId,
			term: s.classrooms.term
		})
		.from(s.classrooms)
		.innerJoin(s.classroomMemberships, eq(s.classroomMemberships.classroomId, s.classrooms.id))
		.where(
			and(
				eq(s.classroomMemberships.userId, studentId),
				eq(s.classroomMemberships.role, 'student'),
				eq(s.classroomMemberships.status, 'active'),
				eq(s.classrooms.status, 'active')
			)
		);
}
export async function curriculum(studentId: string) {
	const rooms = await enrolledClassrooms(studentId);
	const boundRooms = rooms.filter((r) => r.curriculumId || r.subjectId || r.academicLevelId);
	if (!boundRooms.length) return [];
	return db()
		.select({
			id: s.concepts.id,
			name: s.concepts.name,
			description: s.concepts.description,
			minutes: s.concepts.estimatedMinutes,
			topic: s.topics.title,
			chapter: s.chapters.title,
			chapterId: s.chapters.id,
			subject: s.subjects.name,
			subjectId: s.subjects.id,
			level: s.academicLevels.name,
			levelId: s.academicLevels.id,
			curriculum: s.curricula.name,
			curriculumId: s.curricula.id,
			state: s.masteryRecords.masteryState
		})
		.from(s.concepts)
		.innerJoin(s.topics, eq(s.topics.id, s.concepts.topicId))
		.innerJoin(s.chapters, eq(s.chapters.id, s.topics.chapterId))
		.innerJoin(s.subjects, eq(s.subjects.id, s.chapters.subjectId))
		.innerJoin(s.curricula, eq(s.curricula.id, s.subjects.curriculumId))
		.innerJoin(s.academicLevels, eq(s.academicLevels.id, s.chapters.academicLevelId))
		.leftJoin(
			s.masteryRecords,
			and(eq(s.masteryRecords.conceptId, s.concepts.id), eq(s.masteryRecords.studentId, studentId))
		)
		.where(
			and(
				eq(s.concepts.status, 'published'),
				eq(s.topics.status, 'published'),
				eq(s.chapters.status, 'published'),
				eq(s.subjects.status, 'published'),
				eq(s.curricula.status, 'published'),
				eq(s.academicLevels.isActive, true),
				or(
					...boundRooms.map((r) =>
						and(
							r.curriculumId ? eq(s.curricula.id, r.curriculumId) : undefined,
							r.subjectId ? eq(s.subjects.id, r.subjectId) : undefined,
							r.academicLevelId ? eq(s.chapters.academicLevelId, r.academicLevelId) : undefined
						)
					)
				)
			)
		)
		.orderBy(s.subjects.sortOrder, s.chapters.sortOrder, s.topics.sortOrder, s.concepts.sortOrder);
}
export async function learningRecords(studentId: string) {
	const [mastery, mistakes, retention, activity, results, notifications] = await Promise.all([
		db()
			.select({
				id: s.masteryRecords.id,
				conceptId: s.concepts.id,
				name: s.concepts.name,
				score: s.masteryRecords.masteryScore,
				state: s.masteryRecords.masteryState,
				attempts: s.masteryRecords.attemptsCount
			})
			.from(s.masteryRecords)
			.innerJoin(s.concepts, eq(s.concepts.id, s.masteryRecords.conceptId))
			.where(eq(s.masteryRecords.studentId, studentId)),
		db()
			.select({
				id: s.mistakeRecords.id,
				conceptId: s.concepts.id,
				name: s.concepts.name,
				summary: s.mistakeRecords.errorSummary,
				aiAssisted: s.mistakeRecords.aiAssistedDiagnosis,
				createdAt: s.mistakeRecords.createdAt
			})
			.from(s.mistakeRecords)
			.innerJoin(s.concepts, eq(s.concepts.id, s.mistakeRecords.conceptId))
			.where(and(eq(s.mistakeRecords.studentId, studentId), isNull(s.mistakeRecords.resolvedAt)))
			.orderBy(desc(s.mistakeRecords.createdAt))
			.limit(100),
		db()
			.select({
				id: s.retentionSchedules.id,
				conceptId: s.concepts.id,
				name: s.concepts.name,
				nextReviewAt: s.retentionSchedules.nextReviewAt,
				lastReviewedAt: s.retentionSchedules.lastReviewedAt,
				status: s.retentionSchedules.status
			})
			.from(s.retentionSchedules)
			.innerJoin(s.concepts, eq(s.concepts.id, s.retentionSchedules.conceptId))
			.where(eq(s.retentionSchedules.studentId, studentId))
			.orderBy(asc(s.retentionSchedules.nextReviewAt))
			.limit(100),
		db()
			.select({
				id: s.learningActivityEvents.id,
				type: s.learningActivityEvents.eventType,
				occurredAt: s.learningActivityEvents.occurredAt,
				conceptId: s.learningActivityEvents.conceptId,
				seconds: s.learningActivityEvents.durationSeconds
			})
			.from(s.learningActivityEvents)
			.where(eq(s.learningActivityEvents.userId, studentId))
			.orderBy(desc(s.learningActivityEvents.occurredAt))
			.limit(100),
		db()
			.select({
				id: s.assessmentAttempts.id,
				title: s.assessments.title,
				score: s.assessmentAttempts.scorePct,
				status: s.assessmentAttempts.status,
				submittedAt: s.assessmentAttempts.submittedAt
			})
			.from(s.assessmentAttempts)
			.innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAttempts.assessmentId))
			.where(eq(s.assessmentAttempts.studentId, studentId))
			.orderBy(desc(s.assessmentAttempts.startedAt))
			.limit(30),
		db()
			.select({
				id: s.notifications.id,
				title: s.notifications.title,
				body: s.notifications.body,
				isRead: s.notifications.isRead,
				createdAt: s.notifications.createdAt
			})
			.from(s.notifications)
			.where(eq(s.notifications.userId, studentId))
			.orderBy(desc(s.notifications.createdAt))
			.limit(100)
	]);
	return { mastery, mistakes, retention, activity, results, notifications };
}
export async function assignments(studentId: string) {
	const rooms = await enrolledClassrooms(studentId);
	const roomIds = rooms.map((r) => r.id);
	return db()
		.select({
			id: s.assessmentAssignments.id,
			assessmentId: s.assessments.id,
			title: s.assessments.title,
			type: s.assessments.assessmentType,
			minutes: s.assessments.timeLimitMinutes,
			availableFrom: s.assessmentAssignments.availableFrom,
			dueAt: s.assessmentAssignments.dueAt,
			status: s.assessmentAssignments.status
		})
		.from(s.assessmentAssignments)
		.innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAssignments.assessmentId))
		.where(
			and(
				eq(s.assessments.status, 'published'),
				roomIds.length
					? or(
							isNull(s.assessmentAssignments.classroomId),
							inArray(s.assessmentAssignments.classroomId, roomIds)
						)
					: isNull(s.assessmentAssignments.classroomId),
				roomIds.length
					? or(
							eq(s.assessmentAssignments.studentId, studentId),
							and(
								isNull(s.assessmentAssignments.studentId),
								inArray(s.assessmentAssignments.classroomId, roomIds)
							)
						)
					: eq(s.assessmentAssignments.studentId, studentId),
				roomIds.length
					? or(
							and(
								eq(s.assessments.sourceScope, 'canonical'),
								isNull(s.assessments.classroomId)
							),
							inArray(s.assessments.classroomId, roomIds)
						)
					: and(
							eq(s.assessments.sourceScope, 'canonical'),
							isNull(s.assessments.classroomId)
						)
			)
		)
		.orderBy(asc(s.assessmentAssignments.dueAt));
}
