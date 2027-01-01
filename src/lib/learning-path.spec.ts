import { describe, expect, it } from 'vitest';
import { learningPath, type CurriculumEntry } from './learning-path.ts';

describe('grade-first learning path', () => {
	it('keeps identically named subjects and chapters separated by canonical IDs and grade', () => {
		const entry: CurriculumEntry = {
			id: 'c1',
			name: 'Limits',
			levelId: 'g12',
			level: 'Grade 12',
			subjectId: 'math-a',
			subject: 'Math',
			chapterId: 'ch1',
			chapter: 'Chapter 1',
			curriculumId: 'a',
			curriculum: 'Curriculum A'
		};
		const path = learningPath([
			entry,
			{ ...entry, id: 'c2' },
			{ ...entry, id: 'c3', levelId: 'g11', level: 'Grade 11', chapterId: 'ch2' },
			{
				...entry,
				id: 'c4',
				subjectId: 'math-b',
				curriculumId: 'b',
				curriculum: 'Curriculum B',
				chapterId: 'ch3'
			}
		]);
		expect(path.map((grade) => grade.id)).toEqual(['g12', 'g11']);
		expect(path[0].subjects.map((subject) => subject.id)).toEqual(['math-a', 'math-b']);
		expect(path[0].subjects[0].chapters.map((chapter) => chapter.id)).toEqual(['ch1']);
		expect(path[1].subjects[0].chapters.map((chapter) => chapter.id)).toEqual(['ch2']);
	});
	it('does not fabricate grades for an empty curriculum', () => {
		expect(learningPath([])).toEqual([]);
	});
});
