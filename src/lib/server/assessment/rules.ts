export interface ScoringQuestion {
	id: string;
	points: string;
	options: { id: string; isCorrect: boolean }[];
}
export interface Answer {
	questionId: string;
	optionId: string | null;
}
export function deadline(startedAt: Date, minutes: number | null, dueAt: Date | null) {
	const timed = minutes === null ? Infinity : startedAt.getTime() + minutes * 60000;
	const end = Math.min(timed, dueAt?.getTime() ?? Infinity);
	return Number.isFinite(end) ? new Date(end) : null;
}
export function validateAnswers(questions: ScoringQuestion[], answers: Answer[]) {
	if (new Set(answers.map((a) => a.questionId)).size !== answers.length)
		throw new Error('Duplicate question response.');
	for (const answer of answers) {
		const question = questions.find((q) => q.id === answer.questionId);
		if (
			!question ||
			(answer.optionId !== null && !question.options.some((o) => o.id === answer.optionId))
		)
			throw new Error('Invalid question or option.');
	}
}
export function scoreAnswers(questions: ScoringQuestion[], answers: Answer[]) {
	validateAnswers(questions, answers);
	let earned = 0;
	let maximum = 0;
	const responses = questions.map((question) => {
		if (question.options.filter((o) => o.isCorrect).length !== 1)
			throw new Error('Question requires exactly one correct option.');
		const cents = Math.round(Number(question.points) * 100);
		if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('Invalid question points.');
		maximum += cents;
		const answer = answers.find((a) => a.questionId === question.id);
		const correct = question.options.some((o) => o.id === answer?.optionId && o.isCorrect);
		if (correct) earned += cents;
		return {
			questionId: question.id,
			selectedOptionIdsJson: answer?.optionId ? [answer.optionId] : [],
			isCorrect: correct,
			pointsAwarded: (correct ? cents / 100 : 0).toFixed(2)
		};
	});
	if (!maximum) throw new Error('Assessment has no scorable questions.');
	return {
		responses,
		scoreRaw: (earned / 100).toFixed(2),
		scoreMax: (maximum / 100).toFixed(2),
		scorePct: ((earned / maximum) * 100).toFixed(2)
	};
}
