import type {
	ClassroomTransferPolicy,
	FeedbackReleasePolicy,
	FoundationChangePolicy
} from '#lib/server/db/schema.ts';

export interface ChapterConfigCandidate {
	id: string;
	chapterId: string;
	curriculumId: string | null;
	classroomId: string | null;
	foundationAssessmentId: string;
	foundationAssessmentVersion: number;
	mazeAssessmentId: string;
	mazeAssessmentVersion: number;
	passThresholdPct: string | null;
	maxFoundationAttempts: number | null;
	retryCooldownMinutes: number;
	availableFrom: Date | null;
	availableUntil: Date | null;
	feedbackReleasePolicy: FeedbackReleasePolicy;
	foundationChangePolicy: FoundationChangePolicy;
	classroomTransferPolicy: ClassroomTransferPolicy;
	publicationStatus: string;
	version: number;
}

export interface AttemptRecord {
	id: string;
	assessmentId: string;
	assignmentId: string | null;
	assessmentVersion: number;
	status: 'in_progress' | 'submitted' | 'graded' | 'abandoned';
	scorePct: string | null;
	submittedAt: Date | null;
	gradedAt: Date | null;
	assignmentClassroomId?: string | null;
	questionSnapshotJson?: Record<string, unknown> | null;
}

export interface MazeEligibilityResult {
	unlocked: boolean;
	effectivePassThresholdPct: number;
	bestScorePct: number | null;
	qualifyingAttemptId: string | null;
	reason: string;
}

export interface FeedbackPolicyEvaluation {
	policy: FeedbackReleasePolicy;
	canRevealKeys: boolean;
	canRevealWorkedSolutions: boolean;
	canRevealItemFeedback: boolean;
	unavailableReason: string | null;
}

export function toBasisPoints(value: string | number | null | undefined): number | null {
	if (value === null || value === undefined) return null;
	const parsed = Number(value);
	if (!Number.isFinite(parsed)) return null;
	return Math.round(parsed * 100);
}

/**
 * Resolves the effective published chapter assessment config for a student:
 * prefers an active enrolled classroom override over the canonical default (classroomId === null).
 */
export function resolveChapterConfig<T extends ChapterConfigCandidate>(
	configs: T[],
	activeClassroomIds: string[],
	curriculumId: string | null
): T | null {
	const published = configs.filter((c) => c.publicationStatus === 'published');
	if (!published.length) return null;

	const classroomOverride = published.find(
		(c) => c.classroomId !== null && activeClassroomIds.includes(c.classroomId)
	);
	if (classroomOverride) return classroomOverride;

	const canonicalWithCurriculum = published.find(
		(c) =>
			c.classroomId === null && (curriculumId === null || c.curriculumId === null || c.curriculumId === curriculumId)
	);
	return canonicalWithCurriculum ?? null;
}

export function isWithinAvailabilityWindow(
	availableFrom: Date | null,
	availableUntil: Date | null,
	now: Date = new Date()
): { open: boolean; reason: string | null } {
	if (availableFrom && now < availableFrom) {
		return { open: false, reason: 'This chapter assessment is not open yet.' };
	}
	if (availableUntil && now > availableUntil) {
		return { open: false, reason: 'The availability window for this chapter assessment has closed.' };
	}
	return { open: true, reason: null };
}

export function effectivePassThreshold(
	configThresholdPct: string | null,
	assessmentThresholdPct: string
): number {
	const raw = configThresholdPct ?? assessmentThresholdPct;
	const parsed = Number(raw);
	return Number.isFinite(parsed) ? parsed : 70;
}

/**
 * Evaluates whether a student has a qualifying finalized Foundation attempt that unlocks Maze,
 * respecting effective pass threshold, foundation_change_policy, and classroom_transfer_policy.
 */
export function evaluateMazeEligibility(
	config: Pick<
		ChapterConfigCandidate,
		| 'id'
		| 'classroomId'
		| 'foundationAssessmentId'
		| 'foundationAssessmentVersion'
		| 'passThresholdPct'
		| 'foundationChangePolicy'
		| 'classroomTransferPolicy'
	>,
	foundationAssessmentPassThresholdPct: string,
	attempts: AttemptRecord[]
): MazeEligibilityResult {
	const threshold = effectivePassThreshold(
		config.passThresholdPct,
		foundationAssessmentPassThresholdPct
	);
	const thresholdBp = Math.round(threshold * 100);

	const finalizedFoundation = attempts.filter(
		(a) =>
			a.assessmentId === config.foundationAssessmentId &&
			(a.status === 'submitted' || a.status === 'graded') &&
			toBasisPoints(a.scorePct) !== null
	);

	if (!finalizedFoundation.length) {
		return {
			unlocked: false,
			effectivePassThresholdPct: threshold,
			bestScorePct: null,
			qualifyingAttemptId: null,
			reason: `Complete and pass the Foundation test (${threshold}% required) to unlock Maze.`
		};
	}

	let bestBp = -1;
	for (const attempt of finalizedFoundation) {
		const bp = toBasisPoints(attempt.scorePct);
		if (bp !== null && bp > bestBp) bestBp = bp;
	}

	const eligibleAttempts = finalizedFoundation.filter((attempt) => {
		if (
			config.foundationChangePolicy === 'invalidate_on_version_bump' &&
			attempt.assessmentVersion !== config.foundationAssessmentVersion
		) {
			return false;
		}

		if (
			config.classroomTransferPolicy === 'reverify_target_classroom' &&
			config.classroomId !== null
		) {
			const snapClassroom =
				attempt.questionSnapshotJson &&
				typeof attempt.questionSnapshotJson.classroomId === 'string'
					? attempt.questionSnapshotJson.classroomId
					: null;
			const attemptClassroom = attempt.assignmentClassroomId ?? snapClassroom;
			if (attemptClassroom !== config.classroomId) {
				return false;
			}
		}

		return true;
	});

	if (!eligibleAttempts.length) {
		const reason =
			config.foundationChangePolicy === 'invalidate_on_version_bump'
				? 'The Foundation test was updated to a new version. Pass the current version to unlock Maze.'
				: 'Pass the Foundation test in your current classroom to unlock Maze.';
		return {
			unlocked: false,
			effectivePassThresholdPct: threshold,
			bestScorePct: bestBp >= 0 ? bestBp / 100 : null,
			qualifyingAttemptId: null,
			reason
		};
	}

	const qualifying = eligibleAttempts.find((attempt) => {
		const bp = toBasisPoints(attempt.scorePct);
		return bp !== null && bp >= thresholdBp;
	});

	if (qualifying) {
		return {
			unlocked: true,
			effectivePassThresholdPct: threshold,
			bestScorePct: bestBp >= 0 ? bestBp / 100 : null,
			qualifyingAttemptId: qualifying.id,
			reason: 'Foundation test passed. Maze is unlocked.'
		};
	}

	return {
		unlocked: false,
		effectivePassThresholdPct: threshold,
		bestScorePct: bestBp >= 0 ? bestBp / 100 : null,
		qualifyingAttemptId: null,
		reason: `Score at least ${threshold}% on the Foundation test to unlock Maze.`
	};
}

export function retryCooldownRemainingMs(
	attempts: Pick<AttemptRecord, 'status' | 'submittedAt'>[],
	retryCooldownMinutes: number,
	now: Date = new Date()
): number {
	if (retryCooldownMinutes <= 0) return 0;
	const latestSubmitted = attempts
		.filter((a) => (a.status === 'submitted' || a.status === 'graded') && a.submittedAt)
		.sort((a, b) => (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0))[0];
	if (!latestSubmitted?.submittedAt) return 0;
	const nextAllowed = latestSubmitted.submittedAt.getTime() + retryCooldownMinutes * 60_000;
	return Math.max(0, nextAllowed - now.getTime());
}

/**
 * Determines whether answer keys, error explanations, and worked solutions may be shown
 * for a finalized attempt under the effective feedback_release_policy.
 * Never permits revealing keys on in_progress or abandoned attempts.
 */
export function evaluateFeedbackRelease(
	policy: FeedbackReleasePolicy,
	attemptStatus: AttemptRecord['status'],
	dueAt: Date | null,
	now: Date = new Date()
): FeedbackPolicyEvaluation {
	if (attemptStatus === 'in_progress' || attemptStatus === 'abandoned') {
		return {
			policy,
			canRevealKeys: false,
			canRevealWorkedSolutions: false,
			canRevealItemFeedback: false,
			unavailableReason: 'Feedback is only available after you submit your attempt.'
		};
	}

	if (policy === 'never_keys') {
		return {
			policy,
			canRevealKeys: false,
			canRevealWorkedSolutions: false,
			canRevealItemFeedback: false,
			unavailableReason:
				'Answer keys and worked solutions are disabled for this assessment by policy.'
		};
	}

	if (policy === 'after_grading' && attemptStatus !== 'graded') {
		return {
			policy,
			canRevealKeys: false,
			canRevealWorkedSolutions: false,
			canRevealItemFeedback: false,
			unavailableReason: 'Detailed feedback and worked solutions will appear once grading completes.'
		};
	}

	if (policy === 'after_due_date') {
		if (!dueAt || now < dueAt) {
			return {
				policy,
				canRevealKeys: false,
				canRevealWorkedSolutions: false,
				canRevealItemFeedback: false,
				unavailableReason: dueAt
					? 'Answer keys and worked solutions will be released after the due date.'
					: 'Answer keys and worked solutions are held until the release window closes.'
			};
		}
	}

	return {
		policy,
		canRevealKeys: true,
		canRevealWorkedSolutions: true,
		canRevealItemFeedback: true,
		unavailableReason: null
	};
}
