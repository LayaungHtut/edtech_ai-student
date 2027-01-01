import type { ReasoningNodeChoice } from '#lib/server/db/schema.ts';

export interface ExplorerNode {
	id: string;
	stableNodeId: string;
	revisionLabel: string;
	title: string;
	kind: string;
	definition: string;
	appliesWhen: string[];
	doesNotApplyWhen: string[];
	recognitionPrompt: string | null;
	choices: ReasoningNodeChoice[];
	allowsTerminalClassification: boolean;
}

export interface ExplorerLocator {
	sourceDocumentTitle: string | null;
	pdfPageIndex: number;
	printedPageLabel: string | null;
	chapterLabel: string | null;
	sectionLabel: string | null;
	itemType: string;
	exerciseLabel: string | null;
	questionLabel: string | null;
	subquestionLabel: string | null;
	excerpt: string | null;
}

export interface ReverseLinkedProblem {
	reportId: string;
	questionId: string;
	assessmentId: string | null;
	stableNodeId: string;
	prompt: string;
	justification: string;
	coverageStatus: string;
	locator: ExplorerLocator | null;
}

const KIND_PRIORITY: Record<string, number> = {
	principle: 0,
	condition: 1,
	method: 2,
	constraint: 3,
	strategy: 4
};

/**
 * Finds the best starting nodes for Forward Recognition (Problem -> Reasoning):
 * nodes that have a recognition prompt and choices, preferring root nodes that are not
 * targeted by another node's choices and ordering fundamental principles first.
 */
export function findRootDecisionNodes(nodes: ExplorerNode[]): ExplorerNode[] {
	const decisionNodes = nodes.filter(
		(n) => Boolean(n.recognitionPrompt?.trim()) && n.choices.length > 0
	);
	if (!decisionNodes.length) return [];

	const targeted = new Set<string>();
	for (const node of decisionNodes) {
		for (const choice of node.choices) {
			if (choice.targetStableNodeId) targeted.add(choice.targetStableNodeId);
		}
	}

	const roots = decisionNodes.filter((n) => !targeted.has(n.stableNodeId));
	const candidates = roots.length ? roots : decisionNodes;

	return [...candidates].sort((a, b) => {
		const pa = KIND_PRIORITY[a.kind] ?? 99;
		const pb = KIND_PRIORITY[b.kind] ?? 99;
		if (pa !== pb) return pa - pb;
		return a.title.localeCompare(b.title);
	});
}

/**
 * Removes any linked question that belongs to an assessment the student currently has in_progress,
 * ensuring the Reasoning Explorer never leaks hints or classifications for an active test.
 */
export function filterReverseLinksForActiveAttempts<
	T extends { assessmentId: string | null }
>(links: T[], activeAssessmentIds: Iterable<string>): T[] {
	const activeSet = new Set(activeAssessmentIds);
	if (!activeSet.size) return links;
	return links.filter((link) => !link.assessmentId || !activeSet.has(link.assessmentId));
}

export function formatSourceCitation(locator: ExplorerLocator | null): string {
	if (!locator) return 'Approved curriculum problem';
	const parts: string[] = [];
	if (locator.sourceDocumentTitle) parts.push(locator.sourceDocumentTitle);
	if (locator.chapterLabel) parts.push(locator.chapterLabel);
	if (locator.sectionLabel) parts.push(locator.sectionLabel);
	if (locator.printedPageLabel) parts.push(`p. ${locator.printedPageLabel}`);
	else if (locator.pdfPageIndex > 0) parts.push(`PDF p. ${locator.pdfPageIndex}`);
	if (locator.exerciseLabel) parts.push(locator.exerciseLabel);
	if (locator.questionLabel) {
		parts.push(
			locator.subquestionLabel
				? `${locator.questionLabel}${locator.subquestionLabel}`
				: locator.questionLabel
		);
	}
	return parts.join(' · ') || 'Approved curriculum problem';
}
