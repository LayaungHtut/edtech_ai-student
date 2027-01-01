import { error } from '@sveltejs/kit';
import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';
import { curriculum, enrolledClassrooms } from './read';
import {
	canAccessTeachingMaterial,
	isApprovedMediaUrl,
	matchingClassroomIdsForConcept
} from './scope';

export async function conceptDetail(studentId: string, conceptId: string) {
	const available = await curriculum(studentId);
	const concept = available.find((c) => c.id === conceptId);
	if (!concept) error(404, 'This concept is not available in your curriculum.');
	const rooms = await enrolledClassrooms(studentId);
	const matchingRoomIds = matchingClassroomIdsForConcept(rooms, concept);

	const [rawMaterials, objectives, edges] = await Promise.all([
		db()
			.select({
				id: s.teachingMaterials.id,
				title: s.teachingMaterials.title,
				body: s.teachingMaterials.bodyMarkdown,
				mode: s.teachingMaterials.teachingMode,
				sourceScope: s.teachingMaterials.sourceScope,
				classroomId: s.teachingMaterials.classroomId,
				status: s.teachingMaterials.status
			})
			.from(s.teachingMaterials)
			.where(
				and(
					eq(s.teachingMaterials.conceptId, conceptId),
					eq(s.teachingMaterials.status, 'published'),
					matchingRoomIds.length
						? or(
								and(
									eq(s.teachingMaterials.sourceScope, 'teacher'),
									inArray(s.teachingMaterials.classroomId, matchingRoomIds)
								),
								and(
									eq(s.teachingMaterials.sourceScope, 'canonical'),
									or(
										isNull(s.teachingMaterials.classroomId),
										inArray(s.teachingMaterials.classroomId, matchingRoomIds)
									)
								)
							)
						: and(
								eq(s.teachingMaterials.sourceScope, 'canonical'),
								isNull(s.teachingMaterials.classroomId)
							)
				)
			),
		db()
			.select({ id: s.learningObjectives.id, statement: s.learningObjectives.statement })
			.from(s.learningObjectives)
			.where(eq(s.learningObjectives.conceptId, conceptId))
			.orderBy(s.learningObjectives.sortOrder),
		db()
			.select()
			.from(s.conceptRelationships)
			.where(
				and(
					or(
						eq(s.conceptRelationships.sourceConceptId, conceptId),
						eq(s.conceptRelationships.targetConceptId, conceptId)
					),
					inArray(
						s.conceptRelationships.sourceConceptId,
						available.map((c) => c.id)
					),
					inArray(
						s.conceptRelationships.targetConceptId,
						available.map((c) => c.id)
					)
				)
			)
			.limit(24)
	]);

	// Defense-in-depth strict classroom isolation + Teacher-published lectures prioritized first.
	const materials = rawMaterials
		.filter((m) => canAccessTeachingMaterial(m, matchingRoomIds))
		.sort((a, b) => {
			if (a.sourceScope === b.sourceScope) return a.title.localeCompare(b.title);
			return a.sourceScope === 'teacher' ? -1 : 1;
		})
		.map((m) => ({
			id: m.id,
			title: m.title,
			body: m.body,
			mode: m.mode,
			sourceScope: m.sourceScope
		}));

	const ids = new Set([conceptId, ...edges.flatMap((e) => [e.sourceConceptId, e.targetConceptId])]);
	const media = materials.length
		? await db()
				.select({
					id: s.mediaAssets.id,
					materialId: s.mediaAssets.teachingMaterialId,
					url: s.mediaAssets.secureUrl,
					alt: s.mediaAssets.altText
				})
				.from(s.mediaAssets)
				.where(
					and(
						inArray(
							s.mediaAssets.teachingMaterialId,
							materials.map((m) => m.id)
						),
						eq(s.mediaAssets.status, 'active'),
						inArray(s.mediaAssets.mimeType, ['image/png', 'image/jpeg', 'image/webp'])
					)
				)
		: [];
	return {
		concept,
		materials,
		objectives,
		edges,
		nodes: available.filter((c) => ids.has(c.id)),
		media: media.filter((m) => isApprovedMediaUrl(m.url))
	};
}
