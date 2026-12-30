import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { error, type Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';
import { db } from '#lib/server/db/index.ts';
import { profiles, roles, sessions, userRoles, users } from '#lib/server/db/schema.ts';
import { tokenHash } from './password';

export const COOKIE = 'edtech_student_session';
export interface Student {
	id: string;
	email: string;
	displayName: string;
	sessionId: string;
}
export async function validateSession(raw: string): Promise<Student | null> {
	if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) return null;
	const now = new Date();
	const [row] = await db()
		.select({
			id: users.id,
			email: users.email,
			displayName: profiles.displayName,
			sessionId: sessions.id
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.innerJoin(userRoles, eq(userRoles.userId, users.id))
		.innerJoin(roles, eq(roles.id, userRoles.roleId))
		.leftJoin(profiles, eq(profiles.userId, users.id))
		.where(
			and(
				eq(sessions.tokenHash, tokenHash(raw)),
				eq(sessions.appScope, 'student'),
				isNull(sessions.revokedAt),
				gt(sessions.expiresAt, now),
				eq(users.status, 'active'),
				eq(roles.scope, 'student'),
				or(isNull(userRoles.expiresAt), gt(userRoles.expiresAt, now))
			)
		)
		.limit(1);
	return row ? { ...row, displayName: row.displayName || 'Learner' } : null;
}
export function setCookie(cookies: Cookies, token: string, ttlSeconds = 8 * 60 * 60) {
	cookies.set(COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: ttlSeconds
	});
}
export function requireStudent(locals: App.Locals) {
	if (!locals.student) error(401, 'Please sign in to continue.');
	return locals.student;
}
