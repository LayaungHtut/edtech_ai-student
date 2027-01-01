export interface CurriculumEntry {
	id: string;
	name: string;
	levelId: string;
	level: string;
	subjectId: string;
	subject: string;
	chapterId: string;
	chapter: string;
	curriculumId: string;
	curriculum: string;
}

export function learningPath(entries: CurriculumEntry[]) {
	return [...new Map(entries.map((entry) => [entry.levelId, entry])).values()].map((level) => ({
		id: level.levelId,
		name: level.level,
		subjects: [
			...new Map(
				entries
					.filter((entry) => entry.levelId === level.levelId)
					.map((entry) => [entry.subjectId, entry])
			).values()
		].map((subject) => ({
			id: subject.subjectId,
			name: subject.subject,
			curriculum: subject.curriculum,
			chapters: [
				...new Map(
					entries
						.filter(
							(entry) => entry.levelId === level.levelId && entry.subjectId === subject.subjectId
						)
						.map((entry) => [entry.chapterId, entry])
				).values()
			].map((chapter) => ({ id: chapter.chapterId, name: chapter.chapter }))
		}))
	}));
}
