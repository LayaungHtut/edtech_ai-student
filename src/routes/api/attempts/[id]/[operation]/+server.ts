import { error, isHttpError, json } from '@sveltejs/kit';
import { z } from 'zod';
import { requireStudent } from '#lib/server/auth/session.ts';
import { writeAttempt } from '#lib/server/assessment/service.ts';
import { submissionInput } from '#lib/validation.ts';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async ({ request, params, locals }) => {
	try {
		const student = requireStudent(locals);
		if (!z.uuid().safeParse(params.id).success || !['save', 'submit'].includes(params.operation))
			error(404, 'Unknown operation.');
		if (!request.headers.get('content-type')?.startsWith('application/json'))
			error(415, 'Expected JSON.');
		const body = await request.text();
		if (body.length > 65536) error(413, 'Request is too large.');
		let value: unknown;
		try {
			value = JSON.parse(body);
		} catch {
			error(400, 'Invalid JSON.');
		}
		const parsed = submissionInput.safeParse(value);
		if (!parsed.success) error(400, 'Invalid answer submission.');
		return json(
			await writeAttempt(student.id, params.id, parsed.data.answers, params.operation === 'submit')
		);
	} catch (cause) {
		const status = isHttpError(cause) ? cause.status : 500;
		return json(
			{
				error: {
					code: `HTTP_${status}`,
					message: isHttpError(cause)
						? cause.body.message
						: 'Unable to save your work. Please retry.',
					correlationId: locals.correlationId
				}
			},
			{ status }
		);
	}
};
