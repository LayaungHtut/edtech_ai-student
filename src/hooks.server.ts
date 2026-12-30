import { randomUUID } from 'node:crypto';
import { json } from '@sveltejs/kit';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { COOKIE, validateSession } from '#lib/server/auth/session.ts';
import { databaseConfigured } from '#lib/server/db/index.ts';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.correlationId = randomUUID();
	event.locals.student = null;
	if (
		!['GET', 'HEAD', 'OPTIONS'].includes(event.request.method) &&
		event.request.headers.get('origin') !== event.url.origin
	) {
		return json(
			{
				error: {
					code: 'FORBIDDEN',
					message: 'Request origin is not allowed.',
					correlationId: event.locals.correlationId
				}
			},
			{ status: 403 }
		);
	}
	const token = event.cookies.get(COOKIE);
	if (token && databaseConfigured()) {
		try {
			event.locals.student = await validateSession(token);
		} catch {
			return new Response('Learning services are temporarily unavailable.', {
				status: 503,
				headers: { 'cache-control': 'no-store' }
			});
		}
		if (!event.locals.student) event.cookies.delete(COOKIE, { path: '/' });
	}
	const response = await resolve(event);
	response.headers.set('x-correlation-id', event.locals.correlationId);
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('referrer-policy', 'no-referrer');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
	response.headers.set('cache-control', 'private, no-store');
	return response;
};
export const handleError: HandleServerError = ({ event }) => ({
	message: `Something went wrong. Reference: ${event.locals.correlationId}`
});
