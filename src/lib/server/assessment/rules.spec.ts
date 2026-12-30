import { describe, expect, it } from 'vitest';
import { deadline, scoreAnswers, validateAnswers } from './rules';
const questions = [
	{
		id: 'q1',
		points: '1.25',
		options: [
			{ id: 'a', isCorrect: true },
			{ id: 'b', isCorrect: false }
		]
	},
	{
		id: 'q2',
		points: '2.75',
		options: [
			{ id: 'c', isCorrect: true },
			{ id: 'd', isCorrect: false }
		]
	}
];
describe('server assessment rules', () => {
	it('uses weighted answer-key scoring and gives unanswered questions no credit', () => {
		const result = scoreAnswers(questions, [{ questionId: 'q1', optionId: 'a' }]);
		expect(result).toMatchObject({ scoreRaw: '1.25', scoreMax: '4.00', scorePct: '31.25' });
		expect(result.responses[1].isCorrect).toBe(false);
	});
	it('rejects an option from another question', () => {
		expect(() => validateAnswers(questions, [{ questionId: 'q1', optionId: 'c' }])).toThrow(
			'Invalid'
		);
	});
	it('rejects duplicate responses', () => {
		expect(() =>
			validateAnswers(questions, [
				{ questionId: 'q1', optionId: 'a' },
				{ questionId: 'q1', optionId: 'b' }
			])
		).toThrow('Duplicate');
	});
	it('rejects unknown questions', () => {
		expect(() => validateAnswers(questions, [{ questionId: 'foreign', optionId: 'a' }])).toThrow(
			'Invalid'
		);
	});
	it('rejects an invalid published answer key', () => {
		expect(() =>
			scoreAnswers([{ ...questions[0], options: [{ id: 'a', isCorrect: false }] }], [])
		).toThrow('exactly one');
	});
	it('rejects empty banks and invalid points', () => {
		expect(() => scoreAnswers([], [])).toThrow();
		expect(() => scoreAnswers([{ ...questions[0], points: '-1' }], [])).toThrow();
	});
	it('uses the earlier of time limit and assignment deadline', () => {
		const start = new Date('2026-12-30T10:00:00Z');
		expect(deadline(start, 30, new Date('2026-12-30T10:10:00Z'))?.toISOString()).toBe(
			'2026-12-30T10:10:00.000Z'
		);
		expect(deadline(start, 5, null)?.toISOString()).toBe('2026-12-30T10:05:00.000Z');
		expect(deadline(start, null, null)).toBeNull();
	});
});
