import { curriculum } from '#lib/server/learning/read.ts';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals }) => ({
	concepts: locals.student ? await curriculum(locals.student.id) : []
});
