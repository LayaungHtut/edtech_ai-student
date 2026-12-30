import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getAttempt } from '#lib/server/assessment/service.ts';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.student) redirect(303, '/login');
	if (!z.uuid().safeParse(params.id).success) error(404, 'Attempt not found.');
	return { attempt: await getAttempt(locals.student.id, params.id) };
};
