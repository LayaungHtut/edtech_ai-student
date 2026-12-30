import { fail, redirect } from '@sveltejs/kit';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { db, databaseConfigured } from '#lib/server/db/index.ts';
import { platformSettings, profiles, roles, userRoles, users } from '#lib/server/db/schema.ts';
import { hashPassword } from '#lib/server/auth/password.ts';
import { screenNewPassword } from '#lib/server/auth/password-screening.ts';
import { allowRequest } from '#lib/server/security/rate-limit.ts';
import { credentials, passwordInput, profileInput } from '#lib/validation.ts';
import type { Actions, PageServerLoad } from './$types';
const signup = credentials.extend({ password: passwordInput, ...profileInput.shape });
const enabled = z.object({ enabled: z.literal(true) });
export const load: PageServerLoad = async ({ locals }) => {
	if (locals.student) redirect(303, '/');
	if (!databaseConfigured()) return { signupEnabled: false };
	const [setting] = await db()
		.select()
		.from(platformSettings)
		.where(eq(platformSettings.key, 'registration.self_signup_enabled'));
	return { signupEnabled: enabled.safeParse(setting?.valueJson).success };
};
export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		if (!databaseConfigured()) return fail(503, { message: 'Account services are unavailable.' });
		if (!allowRequest(`signup:${getClientAddress()}`, 3))
			return fail(429, { message: 'Please wait before trying again.' });
		const parsed = signup.safeParse(Object.fromEntries(await request.formData()));
		if (!parsed.success)
			return fail(400, {
				message:
					'Complete all fields. Use a password of at least 12 characters with uppercase, lowercase, a number, and a symbol.'
			});
		const safety = await screenNewPassword(parsed.data.password);
		if (safety) return fail(safety.status, { message: safety.message });
		const passwordHash = await hashPassword(parsed.data.password);
		const result = await db().transaction(async (tx) => {
			const [setting] = await tx
				.select()
				.from(platformSettings)
				.where(eq(platformSettings.key, 'registration.self_signup_enabled'))
				.for('share');
			if (!enabled.safeParse(setting?.valueJson).success) return false;
			const [role] = await tx
				.select()
				.from(roles)
				.where(and(eq(roles.slug, 'student'), eq(roles.scope, 'student')));
			if (!role) return false;
			const [user] = await tx
				.insert(users)
				.values({ email: parsed.data.email, passwordHash })
				.onConflictDoNothing()
				.returning({ id: users.id });
			if (!user) return false;
			await tx.insert(profiles).values({
				userId: user.id,
				firstName: parsed.data.firstName,
				lastName: parsed.data.lastName,
				displayName: parsed.data.displayName
			});
			await tx.insert(userRoles).values({ userId: user.id, roleId: role.id });
			return true;
		});
		if (!result)
			return fail(400, {
				message: 'Unable to create this account. Contact your school or try signing in.'
			});
		redirect(303, '/login');
	}
};
