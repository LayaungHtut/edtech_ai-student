import { error, fail } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { learningRecords, enrolledClassrooms, assignments } from '#lib/server/learning/read.ts';
import { requireStudent } from '#lib/server/auth/session.ts';
import { db } from '#lib/server/db/index.ts';
import { notifications } from '#lib/server/db/schema.ts';
import type { Actions, PageServerLoad } from './$types';
const titles: Record<string, string> = {
	practice: 'Practice studio',
	mistakes: 'My mistakes map',
	retention: 'Memory & review',
	analytics: 'My progress',
	history: 'Learning history',
	classrooms: 'My classrooms',
	notifications: 'Notifications'
};
export const load: PageServerLoad = async ({ params, locals }) => {
	if (!Object.hasOwn(titles, params.module)) error(404, 'Page not found.');
	if (!locals.student)
		return {
			module: params.module,
			title: titles[params.module],
			records: null,
			classrooms: [],
			assignments: []
		};
	const [records, classrooms, assigned] = await Promise.all([
		learningRecords(locals.student.id),
		enrolledClassrooms(locals.student.id),
		assignments(locals.student.id)
	]);
	return {
		module: params.module,
		title: titles[params.module],
		records,
		classrooms,
		assignments: assigned
	};
};
export const actions: Actions = {
	read: async ({ params, request, locals }) => {
		const student = requireStudent(locals);
		if (params.module !== 'notifications') error(404, 'Unknown action.');
		const id = z.uuid().safeParse((await request.formData()).get('id'));
		if (!id.success) return fail(400, { message: 'Invalid notification.' });
		await db()
			.update(notifications)
			.set({ isRead: true, readAt: new Date() })
			.where(and(eq(notifications.id, id.data), eq(notifications.userId, student.id)));
		return { message: 'Notification marked as read.' };
	}
};
