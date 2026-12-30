import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { conceptDetail } from '#lib/server/learning/concept.ts';
import { requireStudent } from '#lib/server/auth/session.ts';
import { db } from '#lib/server/db/index.ts';
import { learningActivityEvents } from '#lib/server/db/schema.ts';
import { modes } from '#lib/ui.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.student) redirect(303, '/login');
	if (!z.uuid().safeParse(params.id).success) error(404, 'Concept not found.');
	return conceptDetail(locals.student.id, params.id);
};
export const actions: Actions = {
	view: async ({ params, request, locals }) => {
		const student = requireStudent(locals);
		if (!z.uuid().safeParse(params.id).success) error(404, 'Concept not found.');
		const detail = await conceptDetail(student.id, params.id);
		const form = await request.formData();
		const mode = form.get('mode');
		if (!modes.some((m) => m.id === mode) || !detail.materials.some((m) => m.mode === mode))
			return fail(400, { message: 'That learning mode is not available yet.' });
		await db()
			.insert(learningActivityEvents)
			.values({
				userId: student.id,
				conceptId: params.id,
				eventType: 'content_view',
				metadataJson: { teachingMode: mode }
			});
		return { message: 'Added to your learning history. Reading does not change mastery.' };
	}
};
