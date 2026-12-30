import { fail, redirect } from '@sveltejs/kit';
import { and, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { db, databaseConfigured } from '#lib/server/db/index.ts';
import {
	users,
	roles,
	userRoles,
	sessions,
	learningActivityEvents
} from '#lib/server/db/schema.ts';
import { newToken, tokenHash, verifyPassword } from '#lib/server/auth/password.ts';
import { setCookie } from '#lib/server/auth/session.ts';
import { securityPolicy } from '#lib/server/auth/policy.ts';
import { credentials } from '#lib/validation.ts';
import { allowRequest } from '#lib/server/security/rate-limit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.student) redirect(303, '/');
	return { configured: databaseConfigured() };
};
export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		if (!databaseConfigured())
			return fail(503, { message: 'Sign-in is not connected yet. Please try again later.' });
		if (!allowRequest(`login:${getClientAddress()}`))
			return fail(429, { message: 'Please wait a minute before trying again.' });
		const input = credentials.safeParse(Object.fromEntries(await request.formData()));
		if (!input.success) return fail(400, { message: 'Enter a valid email and password.' });
		const token = newToken();
		const policy = await securityPolicy();
		const accepted = await db().transaction(async (tx) => {
			const [user] = await tx
				.select()
				.from(users)
				.where(sql`lower(${users.email}) = ${input.data.email}`)
				.for('update');
			if (!user || user.status !== 'active' || (user.lockedUntil && user.lockedUntil > new Date()))
				return false;
			if (!(await verifyPassword(input.data.password, user.passwordHash))) {
				const failures =
					(user.lockedUntil && user.lockedUntil <= new Date() ? 0 : user.failedLoginAttempts) + 1;
				await tx
					.update(users)
					.set({
						failedLoginAttempts: failures,
						lockedUntil:
							failures >= policy.maxFailedLogins
								? new Date(Date.now() + policy.lockoutMinutes * 60000)
								: null
					})
					.where(eq(users.id, user.id));
				return false;
			}
			const [role] = await tx
				.select({ id: roles.id })
				.from(userRoles)
				.innerJoin(roles, eq(roles.id, userRoles.roleId))
				.where(
					and(
						eq(userRoles.userId, user.id),
						eq(roles.scope, 'student'),
						or(isNull(userRoles.expiresAt), gt(userRoles.expiresAt, new Date()))
					)
				);
			if (!role) return false;
			await tx.insert(sessions).values({
				userId: user.id,
				tokenHash: tokenHash(token),
				appScope: 'student',
				expiresAt: new Date(Date.now() + policy.hours * 3600000)
			});
			await tx
				.update(users)
				.set({ failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() })
				.where(eq(users.id, user.id));
			await tx.insert(learningActivityEvents).values({ userId: user.id, eventType: 'login' });
			return true;
		});
		if (!accepted)
			return fail(400, {
				message: 'Unable to sign in. Check your credentials or try again later.'
			});
		setCookie(cookies, token, policy.hours * 3600);
		redirect(303, '/');
	}
};
