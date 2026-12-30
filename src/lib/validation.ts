import { z } from 'zod';
export const credentials = z.object({
	email: z
		.email()
		.max(254)
		.transform((s) => s.toLowerCase().trim()),
	password: z.string().min(1).max(256)
});
export const passwordInput = z
	.string()
	.min(12)
	.max(256)
	.regex(/[A-Z]/)
	.regex(/[a-z]/)
	.regex(/[0-9]/)
	.regex(/[^A-Za-z0-9]/);
export const profileInput = z.object({
	displayName: z.string().trim().min(1).max(80),
	firstName: z.string().trim().min(1).max(80),
	lastName: z.string().trim().min(1).max(80)
});
export const answerInput = z
	.object({ questionId: z.uuid(), optionId: z.uuid().nullable() })
	.strict();
export const submissionInput = z.object({ answers: z.array(answerInput).max(300) }).strict();
