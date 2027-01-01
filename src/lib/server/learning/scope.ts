export interface EnrolledClassroomScope {
	id: string;
	curriculumId: string | null;
	subjectId: string | null;
	academicLevelId: string | null;
}

export interface ConceptScope {
	curriculumId: string;
	subjectId: string;
	levelId: string;
}

export interface TeachingMaterialScope {
	sourceScope: 'canonical' | 'teacher';
	classroomId: string | null;
	status: string;
}

/**
 * Checks whether an active enrolled classroom grants visibility to a published concept.
 * A classroom with no curriculum, subject, or academic level binding grants access to nothing.
 */
export function classroomMatchesConcept(
	room: EnrolledClassroomScope,
	concept: ConceptScope
): boolean {
	if (!room.curriculumId && !room.subjectId && !room.academicLevelId) return false;
	if (room.curriculumId && room.curriculumId !== concept.curriculumId) return false;
	if (room.subjectId && room.subjectId !== concept.subjectId) return false;
	if (room.academicLevelId && room.academicLevelId !== concept.levelId) return false;
	return true;
}

export function matchingClassroomIdsForConcept(
	rooms: EnrolledClassroomScope[],
	concept: ConceptScope
): string[] {
	return rooms.filter((r) => classroomMatchesConcept(r, concept)).map((r) => r.id);
}

/**
 * Enforces strict classroom isolation for published teaching materials:
 * - Only `status === 'published'` materials are ever visible to students.
 * - Teacher-uploaded materials (`sourceScope === 'teacher'`) require an explicit `classroomId`
 *   that belongs to the student's active enrolled classrooms for that concept.
 * - Canonical materials (`sourceScope === 'canonical'`) are visible if unscoped (`classroomId === null`)
 *   or scoped to one of the student's matching enrolled classrooms.
 */
export function canAccessTeachingMaterial(
	material: TeachingMaterialScope,
	matchingClassroomIds: string[]
): boolean {
	if (material.status !== 'published') return false;
	if (material.sourceScope === 'teacher') {
		return material.classroomId !== null && matchingClassroomIds.includes(material.classroomId);
	}
	return material.classroomId === null || matchingClassroomIds.includes(material.classroomId);
}

export function isApprovedMediaUrl(rawUrl: string): boolean {
	try {
		const url = new URL(rawUrl);
		return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com';
	} catch {
		return false;
	}
}
