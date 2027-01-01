import { curriculum } from '#lib/server/learning/read.ts';
import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { learningPath } from '#lib/learning-path.ts';
export const load: PageServerLoad = async ({ locals, url }) => {
	const grades = learningPath(locals.student ? await curriculum(locals.student.id) : []);
	const levelId = url.searchParams.get('level');
	const subjectId = url.searchParams.get('subject');
	const grade = grades.find((item) => item.id === levelId) ?? null;
	const subject = grade?.subjects.find((item) => item.id === subjectId) ?? null;
	if (locals.student && ((levelId && !grade) || (subjectId && !subject)))
		error(404, 'This learning path is not available.');
	return { grades, grade, subject };
};
