import { describe, expect, it } from 'vitest';
import {
	canAccessTeachingMaterial,
	classroomMatchesConcept,
	isApprovedMediaUrl,
	matchingClassroomIdsForConcept,
	type ConceptScope,
	type EnrolledClassroomScope
} from './scope';

const grade12Math: ConceptScope = {
	curriculumId: 'curr-1',
	subjectId: 'subj-math',
	levelId: 'lvl-12'
};

const classA: EnrolledClassroomScope = {
	id: 'room-a',
	curriculumId: 'curr-1',
	subjectId: 'subj-math',
	academicLevelId: 'lvl-12'
};

const classB: EnrolledClassroomScope = {
	id: 'room-b',
	curriculumId: 'curr-1',
	subjectId: 'subj-math',
	academicLevelId: 'lvl-12'
};

describe('classroom lecture scoping and isolation', () => {
	it('matches classrooms bound by subject and academic level even when curriculumId is null', () => {
		const subjectOnlyRoom: EnrolledClassroomScope = {
			id: 'room-g9',
			curriculumId: null,
			subjectId: 'subj-math',
			academicLevelId: 'lvl-12'
		};
		expect(classroomMatchesConcept(subjectOnlyRoom, grade12Math)).toBe(true);
		expect(
			classroomMatchesConcept(
				{ id: 'room-empty', curriculumId: null, subjectId: null, academicLevelId: null },
				grade12Math
			)
		).toBe(false);
	});

	it('allows Teacher-uploaded published lectures for enrolled Class A and blocks Class B', () => {
		const matching = matchingClassroomIdsForConcept([classA], grade12Math);
		expect(
			canAccessTeachingMaterial(
				{ sourceScope: 'teacher', classroomId: 'room-a', status: 'published' },
				matching
			)
		).toBe(true);
		expect(
			canAccessTeachingMaterial(
				{ sourceScope: 'teacher', classroomId: 'room-b', status: 'published' },
				matching
			)
		).toBe(false);
		expect(
			canAccessTeachingMaterial(
				{ sourceScope: 'teacher', classroomId: null, status: 'published' },
				matching
			)
		).toBe(false);
		expect(
			canAccessTeachingMaterial(
				{ sourceScope: 'teacher', classroomId: 'room-a', status: 'draft' },
				matching
			)
		).toBe(false);
	});

	it('isolates Class B even when student is enrolled in another class of the same subject', () => {
		const matching = matchingClassroomIdsForConcept([classA], grade12Math);
		expect(matching).toEqual(['room-a']);
		expect(
			canAccessTeachingMaterial(
				{ sourceScope: 'canonical', classroomId: classB.id, status: 'published' },
				matching
			)
		).toBe(false);
		expect(
			canAccessTeachingMaterial(
				{ sourceScope: 'canonical', classroomId: null, status: 'published' },
				matching
			)
		).toBe(true);
	});

	it('accepts HTTPS Cloudinary media URLs and rejects other origins', () => {
		expect(isApprovedMediaUrl('https://res.cloudinary.com/demo/image/upload/v1/ch5.png')).toBe(
			true
		);
		expect(isApprovedMediaUrl('http://res.cloudinary.com/demo/image/upload/v1/ch5.png')).toBe(
			false
		);
		expect(isApprovedMediaUrl('https://example.com/ch5.png')).toBe(false);
	});
});
