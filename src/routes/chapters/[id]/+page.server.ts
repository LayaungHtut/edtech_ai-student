import { error, redirect } from '@sveltejs/kit';
import { requireStudent } from '#lib/server/auth/session.ts';
import { curriculum } from '#lib/server/learning/read.ts';
import { conceptDetail } from '#lib/server/learning/concept.ts';
import {
	getChapterProgression,
	startChapterStageAttempt
} from '#lib/server/assessment/service.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const student = requireStudent(locals);
	const concepts = (await curriculum(student.id)).filter((item) => item.chapterId === params.id);
	if (!concepts.length) error(404, 'This chapter is not available in your curriculum.');
	const selectedId = url.searchParams.get('concept') ?? concepts[0].id;
	if (!concepts.some((item) => item.id === selectedId))
		error(404, 'This concept is not in this chapter.');
	const [detail, progression] = await Promise.all([
		conceptDetail(student.id, selectedId),
		getChapterProgression(student.id, params.id, concepts[0].curriculumId)
	]);
	return { concepts, detail, progression };
};

export const actions: Actions = {
	startFoundation: async ({ locals, params }) => {
		const student = requireStudent(locals);
		const concepts = (await curriculum(student.id)).filter((item) => item.chapterId === params.id);
		if (!concepts.length) error(404, 'This chapter is not available in your curriculum.');
		const attemptId = await startChapterStageAttempt(
			student.id,
			params.id,
			concepts[0].curriculumId,
			'foundation'
		);
		redirect(303, `/assessments/attempts/${attemptId}`);
	},
	startMaze: async ({ locals, params }) => {
		const student = requireStudent(locals);
		const concepts = (await curriculum(student.id)).filter((item) => item.chapterId === params.id);
		if (!concepts.length) error(404, 'This chapter is not available in your curriculum.');
		const attemptId = await startChapterStageAttempt(
			student.id,
			params.id,
			concepts[0].curriculumId,
			'maze'
		);
		redirect(303, `/assessments/attempts/${attemptId}`);
	}
};
