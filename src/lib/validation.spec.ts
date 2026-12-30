import { expect, it } from 'vitest';
import { submissionInput } from './validation';
it('rejects client-supplied score, mastery, identity, and session fields', () => {
	for (const field of ['score', 'mastery', 'studentId', 'session'])
		expect(submissionInput.safeParse({ answers: [], [field]: 'untrusted' }).success).toBe(false);
});
