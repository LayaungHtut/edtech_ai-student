import { describe, expect, it } from 'vitest';
import {
	evaluateFeedbackRelease,
	evaluateMazeEligibility,
	resolveChapterConfig,
	retryCooldownRemainingMs,
	type AttemptRecord,
	type ChapterConfigCandidate
} from './progression';

const baseConfig: ChapterConfigCandidate = {
	id: 'cfg-canonical',
	chapterId: 'ch-1',
	curriculumId: 'curr-1',
	classroomId: null,
	foundationAssessmentId: 'assess-foundation',
	foundationAssessmentVersion: 2,
	mazeAssessmentId: 'assess-maze',
	mazeAssessmentVersion: 1,
	passThresholdPct: '75.00',
	maxFoundationAttempts: 3,
	retryCooldownMinutes: 10,
	availableFrom: null,
	availableUntil: null,
	feedbackReleasePolicy: 'after_submission',
	foundationChangePolicy: 'preserve_existing_passes',
	classroomTransferPolicy: 'portable_same_curriculum',
	publicationStatus: 'published',
	version: 1
};

const makeAttempt = (overrides: Partial<AttemptRecord> = {}): AttemptRecord => ({
	id: 'att-1',
	assessmentId: 'assess-foundation',
	assignmentId: null,
	assessmentVersion: 2,
	status: 'graded',
	scorePct: '80.00',
	submittedAt: new Date('2027-01-01T10:00:00Z'),
	gradedAt: new Date('2027-01-01T10:00:01Z'),
	assignmentClassroomId: null,
	questionSnapshotJson: null,
	...overrides
});

describe('chapter Foundation -> Maze progression rules', () => {
	it('prefers an active classroom override over canonical default and ignores drafts', () => {
		const draftOverride = {
			...baseConfig,
			id: 'cfg-draft',
			classroomId: 'room-1',
			publicationStatus: 'draft'
		};
		const roomOverride = {
			...baseConfig,
			id: 'cfg-room',
			classroomId: 'room-1',
			publicationStatus: 'published'
		};
		expect(resolveChapterConfig([baseConfig, draftOverride], ['room-1'], 'curr-1')?.id).toBe(
			'cfg-canonical'
		);
		expect(resolveChapterConfig([baseConfig, roomOverride], ['room-1'], 'curr-1')?.id).toBe(
			'cfg-room'
		);
		expect(resolveChapterConfig([roomOverride], ['room-other'], 'curr-1')).toBeNull();
	});

	it('handles below, exactly at, and above effective pass threshold', () => {
		expect(
			evaluateMazeEligibility(baseConfig, '70.00', [makeAttempt({ scorePct: '74.99' })]).unlocked
		).toBe(false);
		expect(
			evaluateMazeEligibility(baseConfig, '70.00', [makeAttempt({ scorePct: '75.00' })]).unlocked
		).toBe(true);
		expect(
			evaluateMazeEligibility(baseConfig, '70.00', [makeAttempt({ scorePct: '92.50' })]).unlocked
		).toBe(true);
	});

	it('never unlocks Maze for in_progress or abandoned attempts', () => {
		const res = evaluateMazeEligibility(baseConfig, '70.00', [
			makeAttempt({ status: 'in_progress', scorePct: '100.00' }),
			makeAttempt({ id: 'att-2', status: 'abandoned', scorePct: '100.00' })
		]);
		expect(res.unlocked).toBe(false);
		expect(res.qualifyingAttemptId).toBeNull();
	});

	it('respects foundation_change_policy for version bumps and threshold increases', () => {
		const oldVersionPass = makeAttempt({ assessmentVersion: 1, scorePct: '80.00' });
		expect(
			evaluateMazeEligibility(
				{ ...baseConfig, foundationChangePolicy: 'preserve_existing_passes' },
				'70.00',
				[oldVersionPass]
			).unlocked
		).toBe(true);
		expect(
			evaluateMazeEligibility(
				{ ...baseConfig, foundationChangePolicy: 'invalidate_on_version_bump' },
				'70.00',
				[oldVersionPass]
			).unlocked
		).toBe(false);
		expect(
			evaluateMazeEligibility(
				{
					...baseConfig,
					passThresholdPct: '85.00',
					foundationChangePolicy: 'reevaluate_on_threshold_increase'
				},
				'70.00',
				[oldVersionPass]
			).unlocked
		).toBe(false);
	});

	it('respects classroom_transfer_policy when reverify_target_classroom is active', () => {
		const roomConfig = {
			...baseConfig,
			classroomId: 'room-b',
			classroomTransferPolicy: 'reverify_target_classroom' as const
		};
		const fromRoomA = makeAttempt({ assignmentClassroomId: 'room-a', scorePct: '90.00' });
		const fromRoomB = makeAttempt({
			id: 'att-b',
			questionSnapshotJson: { classroomId: 'room-b' },
			scorePct: '80.00'
		});
		expect(evaluateMazeEligibility(roomConfig, '70.00', [fromRoomA]).unlocked).toBe(false);
		expect(evaluateMazeEligibility(roomConfig, '70.00', [fromRoomA, fromRoomB]).unlocked).toBe(
			true
		);
	});

	it('enforces retry cooldown after finalized attempts', () => {
		const now = new Date('2027-01-01T10:04:00Z');
		expect(retryCooldownRemainingMs([makeAttempt()], 10, now)).toBe(6 * 60_000);
		expect(retryCooldownRemainingMs([makeAttempt()], 3, now)).toBe(0);
	});

	it('enforces feedback_release_policy strictly', () => {
		const now = new Date('2027-01-01T12:00:00Z');
		expect(evaluateFeedbackRelease('after_submission', 'in_progress', null, now).canRevealKeys).toBe(
			false
		);
		expect(evaluateFeedbackRelease('after_submission', 'submitted', null, now).canRevealKeys).toBe(
			true
		);
		expect(evaluateFeedbackRelease('after_grading', 'submitted', null, now).canRevealKeys).toBe(
			false
		);
		expect(evaluateFeedbackRelease('after_grading', 'graded', null, now).canRevealKeys).toBe(true);
		expect(
			evaluateFeedbackRelease('after_due_date', 'graded', new Date('2027-01-02T00:00:00Z'), now)
				.canRevealKeys
		).toBe(false);
		expect(
			evaluateFeedbackRelease('after_due_date', 'graded', new Date('2027-01-01T11:00:00Z'), now)
				.canRevealKeys
		).toBe(true);
		expect(evaluateFeedbackRelease('never_keys', 'graded', null, now).canRevealKeys).toBe(false);
	});
});
