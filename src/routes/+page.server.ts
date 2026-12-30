import { assignments, curriculum, learningRecords } from '#lib/server/learning/read.ts';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.student) return { records: null, concepts: [], assignments: [] };
	const [records, concepts, assigned] = await Promise.all([
		learningRecords(locals.student.id),
		curriculum(locals.student.id),
		assignments(locals.student.id)
	]);
	return { records, concepts, assignments: assigned };
};
