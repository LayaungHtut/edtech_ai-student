import { error } from '@sveltejs/kit';
import { requireStudent } from '#lib/server/auth/session.ts';
import { curriculum } from '#lib/server/learning/read.ts';
import { conceptDetail } from '#lib/server/learning/concept.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const student = requireStudent(locals);
	const concepts = (await curriculum(student.id)).filter((item) => item.chapterId === params.id);
	if (!concepts.length) error(404, 'This chapter is not available in your curriculum.');
	const selectedId = url.searchParams.get('concept') ?? concepts[0].id;
	if (!concepts.some((item) => item.id === selectedId))
		error(404, 'This concept is not in this chapter.');
	return { concepts, detail: await conceptDetail(student.id, selectedId) };
};
