import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { assignments } from '#lib/server/learning/read.ts';
import { requireStudent } from '#lib/server/auth/session.ts';
import { startAttempt } from '#lib/server/assessment/service.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals }) => ({
	assignments: locals.student ? await assignments(locals.student.id) : []
});
export const actions: Actions = {
	start: async ({ request, locals }) => {
		const student = requireStudent(locals);
		const id = z.uuid().safeParse((await request.formData()).get('assignmentId'));
		if (!id.success) error(400, 'Invalid assessment assignment.');
		redirect(303, `/assessments/attempts/${await startAttempt(student.id, id.data)}`);
	}
};
