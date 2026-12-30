export function assignmentAccess(
	studentId: string,
	target: { studentId: string | null; classroomId: string | null },
	assessment: { sourceScope: 'canonical' | 'teacher'; classroomId: string | null },
	activeClassrooms: string[]
) {
	if (!target.studentId && !target.classroomId) return false;
	if (target.studentId && target.studentId !== studentId) return false;
	if (target.classroomId && !activeClassrooms.includes(target.classroomId)) return false;
	if (
		assessment.sourceScope === 'teacher' &&
		(!assessment.classroomId || !activeClassrooms.includes(assessment.classroomId))
	)
		return false;
	return true;
}
