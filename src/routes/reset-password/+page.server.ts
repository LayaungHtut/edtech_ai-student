import { fail, redirect } from '@sveltejs/kit';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db, databaseConfigured } from '#lib/server/db/index.ts';
import { passwordResetTokens, sessions, users } from '#lib/server/db/schema.ts';
import { hashPassword, tokenHash } from '#lib/server/auth/password.ts';
import { screenNewPassword } from '#lib/server/auth/password-screening.ts';
import { passwordInput } from '#lib/validation.ts';
import { allowRequest } from '#lib/server/security/rate-limit.ts';
import type { Actions } from './$types';
export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		if (!databaseConfigured()) return fail(503, { message: 'Account services are unavailable.' });
		if (!allowRequest(`reset:${getClientAddress()}`, 3))
			return fail(429, { message: 'Please wait before trying again.' });
		const form = await request.formData();
		const token = form.get('token');
		const password = passwordInput.safeParse(form.get('password'));
		if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token) || !password.success)
			return fail(400, { message: 'Enter a valid reset token and a strong password.' });
		const safety = await screenNewPassword(password.data);
		if (safety) return fail(safety.status, { message: safety.message });
		const changed = await db().transaction(async (tx) => {
			const [reset] = await tx
				.select()
				.from(passwordResetTokens)
				.where(
					and(
						eq(passwordResetTokens.tokenHash, tokenHash(token)),
						isNull(passwordResetTokens.usedAt),
						gt(passwordResetTokens.expiresAt, new Date())
					)
				)
				.for('update');
			if (!reset) return false;
			const [user] = await tx.select().from(users).where(eq(users.id, reset.userId)).for('update');
			if (!user || user.status !== 'active') return false;
			await tx
				.update(users)
				.set({
					passwordHash: await hashPassword(password.data),
					passwordChangedAt: new Date(),
					failedLoginAttempts: 0,
					lockedUntil: null
				})
				.where(eq(users.id, user.id));
			await tx
				.update(passwordResetTokens)
				.set({ usedAt: new Date() })
				.where(eq(passwordResetTokens.userId, user.id));
			await tx
				.update(sessions)
				.set({ revokedAt: new Date(), revokedReason: 'password_reset' })
				.where(eq(sessions.userId, user.id));
			return true;
		});
		if (!changed) return fail(400, { message: 'This reset token is invalid or expired.' });
		redirect(303, '/login');
	}
};
