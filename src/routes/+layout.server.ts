import { databaseConfigured } from '#lib/server/db/index.ts';
import type { LayoutServerLoad } from './$types';
export const load: LayoutServerLoad = ({ locals }) => ({
	student: locals.student
		? { displayName: locals.student.displayName, email: locals.student.email }
		: null,
	configured: databaseConfigured()
});
