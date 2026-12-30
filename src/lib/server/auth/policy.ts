import { eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { db } from '#lib/server/db/index.ts';
import { platformSettings } from '#lib/server/db/schema.ts';

// The documented defaults and setting payload are owned by Admin's seed-system.ts.
export const securityPolicySchema = z.object({
	hours: z.number().int().min(1).max(24),
	maxFailedLogins: z.number().int().min(1).max(20),
	lockoutMinutes: z.number().int().min(1).max(1440)
});
export async function securityPolicy() {
	const [setting] = await db()
		.select({ value: platformSettings.valueJson })
		.from(platformSettings)
		.where(eq(platformSettings.key, 'security.session_ttl_hours'));
	const parsed = securityPolicySchema.safeParse(
		setting?.value ?? { hours: 8, maxFailedLogins: 5, lockoutMinutes: 15 }
	);
	if (!parsed.success) error(503, 'Account security settings need review. Please contact support.');
	return parsed.data;
}
