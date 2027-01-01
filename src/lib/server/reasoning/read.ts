import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';
import { enrolledClassrooms } from '#lib/server/learning/read.ts';
import {
	filterReverseLinksForActiveAttempts,
	findRootDecisionNodes,
	type ExplorerLocator,
	type ExplorerNode,
	type ReverseLinkedProblem
} from './explorer';

export interface ReasoningModelOption {
	id: string;
	code: string;
	title: string;
	description: string;
	scope: string;
	subjectId: string | null;
	curriculumId: string | null;
	versionId: string;
	versionNumber: number;
	changeSummary: string;
}

export interface ReasoningRelationshipView {
	id: string;
	sourceStableNodeId: string;
	targetStableNodeId: string;
	relationshipType: string;
	notes: string | null;
}

export interface ReasoningExplorerData {
	models: ReasoningModelOption[];
	selectedModel: ReasoningModelOption | null;
	nodes: ExplorerNode[];
	rootNodeIds: string[];
	relationships: ReasoningRelationshipView[];
	linkedProblemsByNode: Record<string, ReverseLinkedProblem[]>;
}

export async function getReasoningExplorerData(
	studentId: string,
	options: { modelId?: string | null; subjectId?: string | null } = {}
): Promise<ReasoningExplorerData> {
	const rooms = await enrolledClassrooms(studentId);
	if (!rooms.length) {
		return {
			models: [],
			selectedModel: null,
			nodes: [],
			rootNodeIds: [],
			relationships: [],
			linkedProblemsByNode: {}
		};
	}

	const classroomIds = rooms.map((r) => r.id);
	const curriculumIds = [
		...new Set(rooms.map((r) => r.curriculumId).filter((v): v is string => Boolean(v)))
	];
	const subjectIds = [
		...new Set(rooms.map((r) => r.subjectId).filter((v): v is string => Boolean(v)))
	];

	const rawModels = await db()
		.select({
			id: s.reasoningModels.id,
			code: s.reasoningModels.code,
			title: s.reasoningModels.title,
			description: s.reasoningModels.description,
			scope: s.reasoningModels.scope,
			subjectId: s.reasoningModels.subjectId,
			curriculumId: s.reasoningModels.curriculumId,
			classroomId: s.reasoningModels.classroomId,
			versionId: s.reasoningModelVersions.id,
			versionNumber: s.reasoningModelVersions.versionNumber,
			changeSummary: s.reasoningModelVersions.changeSummary
		})
		.from(s.reasoningModels)
		.innerJoin(
			s.reasoningModelVersions,
			and(
				eq(s.reasoningModelVersions.id, s.reasoningModels.currentPublishedVersionId),
				eq(s.reasoningModelVersions.status, 'published')
			)
		)
		.where(
			or(
				and(
					eq(s.reasoningModels.scope, 'classroom'),
					inArray(s.reasoningModels.classroomId, classroomIds)
				),
				and(
					eq(s.reasoningModels.scope, 'global'),
					or(
						isNull(s.reasoningModels.curriculumId),
						curriculumIds.length
							? inArray(s.reasoningModels.curriculumId, curriculumIds)
							: isNull(s.reasoningModels.curriculumId)
					),
					or(
						isNull(s.reasoningModels.subjectId),
						subjectIds.length
							? inArray(s.reasoningModels.subjectId, subjectIds)
							: isNull(s.reasoningModels.subjectId)
					)
				)
			)
		)
		.orderBy(asc(s.reasoningModels.title));

	const models: ReasoningModelOption[] = rawModels.map((m) => ({
		id: m.id,
		code: m.code,
		title: m.title,
		description: m.description,
		scope: m.scope,
		subjectId: m.subjectId,
		curriculumId: m.curriculumId,
		versionId: m.versionId,
		versionNumber: m.versionNumber,
		changeSummary: m.changeSummary
	}));

	if (!models.length) {
		return {
			models: [],
			selectedModel: null,
			nodes: [],
			rootNodeIds: [],
			relationships: [],
			linkedProblemsByNode: {}
		};
	}

	const selectedModel =
		(options.modelId ? models.find((m) => m.id === options.modelId) : null) ??
		(options.subjectId ? models.find((m) => m.subjectId === options.subjectId) : null) ??
		models[0];

	const [nodeRows, relationships, activeAttempts, rawLinks] = await Promise.all([
		db()
			.select()
			.from(s.reasoningNodeRevisions)
			.where(
				and(
					eq(s.reasoningNodeRevisions.modelVersionId, selectedModel.versionId),
					eq(s.reasoningNodeRevisions.reviewState, 'approved')
				)
			)
			.orderBy(asc(s.reasoningNodeRevisions.title)),
		db()
			.select({
				id: s.reasoningNodeRelationships.id,
				sourceStableNodeId: s.reasoningNodeRelationships.sourceStableNodeId,
				targetStableNodeId: s.reasoningNodeRelationships.targetStableNodeId,
				relationshipType: s.reasoningNodeRelationships.relationshipType,
				notes: s.reasoningNodeRelationships.notes
			})
			.from(s.reasoningNodeRelationships)
			.where(eq(s.reasoningNodeRelationships.modelVersionId, selectedModel.versionId)),
		db()
			.select({ assessmentId: s.assessmentAttempts.assessmentId })
			.from(s.assessmentAttempts)
			.where(
				and(
					eq(s.assessmentAttempts.studentId, studentId),
					eq(s.assessmentAttempts.status, 'in_progress')
				)
			),
		// Governance: never select solutionMarkdown or answerOptions here so no answer keys can leak.
		db()
			.select({
				reportId: s.classificationNodeLinks.reportId,
				stableNodeId: s.classificationNodeLinks.stableNodeId,
				justification: s.classificationNodeLinks.justification,
				questionId: s.questionClassificationReports.questionId,
				coverageStatus: s.questionClassificationReports.coverageStatus,
				promptMarkdown: s.assessmentQuestions.promptMarkdown,
				assessmentId: s.assessmentQuestions.assessmentId,
				questionStatus: s.assessmentQuestions.status,
				locatorId: s.sourceLocators.id,
				pdfPageIndex: s.sourceLocators.pdfPageIndex,
				printedPageLabel: s.sourceLocators.printedPageLabel,
				chapterLabel: s.sourceLocators.chapterLabel,
				sectionLabel: s.sourceLocators.sectionLabel,
				itemType: s.sourceLocators.itemType,
				exerciseLabel: s.sourceLocators.exerciseLabel,
				questionLabel: s.sourceLocators.questionLabel,
				subquestionLabel: s.sourceLocators.subquestionLabel,
				extractedExcerpt: s.sourceLocators.extractedExcerpt,
				correctedExcerpt: s.sourceLocators.correctedExcerpt,
				sourceDocTitle: s.sourceDocuments.title
			})
			.from(s.classificationNodeLinks)
			.innerJoin(
				s.questionClassificationReports,
				eq(s.questionClassificationReports.id, s.classificationNodeLinks.reportId)
			)
			.innerJoin(
				s.assessmentQuestions,
				eq(s.assessmentQuestions.id, s.questionClassificationReports.questionId)
			)
			.leftJoin(
				s.sourceLocators,
				or(
					eq(s.sourceLocators.id, s.classificationNodeLinks.sourceLocatorId),
					and(
						isNull(s.classificationNodeLinks.sourceLocatorId),
						eq(s.sourceLocators.id, s.questionClassificationReports.sourceLocatorId)
					)
				)
			)
			.leftJoin(s.sourceDocuments, eq(s.sourceDocuments.id, s.sourceLocators.sourceDocumentId))
			.where(
				and(
					eq(s.questionClassificationReports.modelVersionId, selectedModel.versionId),
					eq(s.questionClassificationReports.reviewState, 'approved'),
					eq(s.questionClassificationReports.isOutdated, false),
					eq(s.assessmentQuestions.status, 'published')
				)
			)
	]);

	const nodes: ExplorerNode[] = nodeRows.map((row) => ({
		id: row.id,
		stableNodeId: row.stableNodeId,
		revisionLabel: row.revisionLabel,
		title: row.title,
		kind: row.kind,
		definition: row.definition,
		appliesWhen: Array.isArray(row.appliesWhenJson) ? row.appliesWhenJson : [],
		doesNotApplyWhen: Array.isArray(row.doesNotApplyWhenJson) ? row.doesNotApplyWhenJson : [],
		recognitionPrompt: row.recognitionPrompt,
		choices: Array.isArray(row.choicesJson) ? row.choicesJson : [],
		allowsTerminalClassification: row.allowsTerminalClassification
	}));

	const safeLinks = filterReverseLinksForActiveAttempts(
		rawLinks,
		activeAttempts.map((a) => a.assessmentId)
	);

	const linkedProblemsByNode: Record<string, ReverseLinkedProblem[]> = {};
	for (const row of safeLinks) {
		const locator: ExplorerLocator | null = row.locatorId
			? {
					sourceDocumentTitle: row.sourceDocTitle ?? null,
					pdfPageIndex: row.pdfPageIndex ?? 0,
					printedPageLabel: row.printedPageLabel ?? null,
					chapterLabel: row.chapterLabel ?? null,
					sectionLabel: row.sectionLabel ?? null,
					itemType: row.itemType ?? 'exercise',
					exerciseLabel: row.exerciseLabel ?? null,
					questionLabel: row.questionLabel ?? null,
					subquestionLabel: row.subquestionLabel ?? null,
					excerpt: row.correctedExcerpt ?? row.extractedExcerpt ?? null
				}
			: null;
		const list = linkedProblemsByNode[row.stableNodeId] ?? [];
		list.push({
			reportId: row.reportId,
			questionId: row.questionId,
			assessmentId: row.assessmentId,
			stableNodeId: row.stableNodeId,
			prompt: row.promptMarkdown,
			justification: row.justification,
			coverageStatus: row.coverageStatus,
			locator
		});
		linkedProblemsByNode[row.stableNodeId] = list;
	}

	const rootNodeIds = findRootDecisionNodes(nodes).map((n) => n.stableNodeId);

	return {
		models,
		selectedModel,
		nodes,
		rootNodeIds,
		relationships,
		linkedProblemsByNode
	};
}
