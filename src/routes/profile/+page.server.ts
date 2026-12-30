import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { profiles, sessions, users } from '#lib/server/db/schema.ts';
import { COOKIE, requireStudent } from '#lib/server/auth/session.ts';
import { hashPassword, verifyPassword } from '#lib/server/auth/password.ts';
import { screenNewPassword } from '#lib/server/auth/password-screening.ts';
import { profileInput, passwordInput } from '#lib/validation.ts';
import { allowRequest } from '#lib/server/security/rate-limit.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.student) redirect(303, '/login');
	const [profile] = await db()
		.select()
		.from(profiles)
		.where(eq(profiles.userId, locals.student.id));
	return { profile };
};
export const actions: Actions = {
	profile: async ({ request, locals }) => {
		const student = requireStudent(locals);
		const parsed = profileInput.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success) return fail(400, { message: 'Enter valid names of up to 80 characters.' });
		await db()
			.insert(profiles)
			.values({ ...parsed.data, userId: student.id })
			.onConflictDoUpdate({
				target: profiles.userId,
				set: { ...parsed.data, updatedAt: new Date() }
			});
		return { message: 'Profile saved.' };
	},
	password: async ({ request, locals, cookies }) => {
		const student = requireStudent(locals);
		if (!allowRequest(`password:${student.id}`, 3))
			return fail(429, { message: 'Please wait before trying again.' });
		const form = await request.formData();
		const password = passwordInput.safeParse(form.get('newPassword'));
		const current = form.get('currentPassword');
		if (!password.success || typeof current !== 'string' || current.length > 256)
			return fail(400, {
				message: 'Use at least 12 characters with uppercase, lowercase, a number, and a symbol.'
			});
		const safety = await screenNewPassword(password.data);
		if (safety) return fail(safety.status, { message: safety.message });
		const changed = await db().transaction(async (tx) => {
			const [user] = await tx.select().from(users).where(eq(users.id, student.id)).for('update');
			if (!user || !(await verifyPassword(current, user.passwordHash))) return false;
			await tx
				.update(users)
				.set({
					passwordHash: await hashPassword(password.data),
					passwordChangedAt: new Date(),
					updatedAt: new Date()
				})
				.where(eq(users.id, student.id));
			await tx
				.update(sessions)
				.set({ revokedAt: new Date(), revokedReason: 'password_change' })
				.where(eq(sessions.userId, student.id));
			return true;
		});
		if (!changed) return fail(400, { message: 'Current password was not accepted.' });
		cookies.delete(COOKIE, { path: '/' });
		redirect(303, '/login');
	}
};
