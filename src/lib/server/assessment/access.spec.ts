import { expect, it } from 'vitest';
import { assignmentAccess } from './access';
const canonical = { sourceScope: 'canonical' as const, classroomId: null };
it('rejects another student and untargeted assignments', () => {
	expect(assignmentAccess('self', { studentId: 'other', classroomId: null }, canonical, [])).toBe(
		false
	);
	expect(assignmentAccess('self', { studentId: null, classroomId: null }, canonical, [])).toBe(
		false
	);
});
it('requires active enrollment even for directly assigned classroom work', () => {
	expect(assignmentAccess('self', { studentId: 'self', classroomId: 'room' }, canonical, [])).toBe(
		false
	);
	expect(
		assignmentAccess('self', { studentId: 'self', classroomId: 'room' }, canonical, ['room'])
	).toBe(true);
});
it('does not expose teacher content from another classroom', () => {
	expect(
		assignmentAccess(
			'self',
			{ studentId: 'self', classroomId: null },
			{ sourceScope: 'teacher', classroomId: 'other' },
			['room']
		)
	).toBe(false);
});
it('permits a canonical individual assignment', () => {
	expect(assignmentAccess('self', { studentId: 'self', classroomId: null }, canonical, [])).toBe(
		true
	);
});
