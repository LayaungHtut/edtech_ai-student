import { redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { sessions } from '#lib/server/db/schema.ts';
import { COOKIE, requireStudent } from '#lib/server/auth/session.ts';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async ({ locals, cookies }) => {
	const student = requireStudent(locals);
	await db()
		.update(sessions)
		.set({ revokedAt: new Date(), revokedReason: 'logout' })
		.where(and(eq(sessions.id, student.sessionId), eq(sessions.userId, student.id)));
	cookies.delete(COOKIE, { path: '/' });
	redirect(303, '/login');
};
