import { describe, expect, it } from 'vitest';
import {
	filterReverseLinksForActiveAttempts,
	findRootDecisionNodes,
	formatSourceCitation,
	type ExplorerNode
} from './explorer';

const makeNode = (overrides: Partial<ExplorerNode> = {}): ExplorerNode => ({
	id: 'rev-1',
	stableNodeId: 'node-1',
	revisionLabel: 'r1',
	title: 'Multiplication Principle',
	kind: 'principle',
	definition: 'Multiply choices across sequential independent stages.',
	appliesWhen: ['Independent sequential choices'],
	doesNotApplyWhen: ['Mutually exclusive cases'],
	recognitionPrompt: 'Are you combining sequential stages or choosing between disjoint cases?',
	choices: [
		{
			choiceId: 'c1',
			label: 'Sequential stages',
			requiredEvidence: 'Each step happens one after another',
			targetStableNodeId: 'node-order',
			isTerminal: false
		}
	],
	allowsTerminalClassification: false,
	...overrides
});

describe('Reasoning Explorer helpers', () => {
	it('selects untargeted principle decision nodes as Forward Recognition roots', () => {
		const root = makeNode({ stableNodeId: 'node-root', kind: 'principle' });
		const child = makeNode({
			id: 'rev-2',
			stableNodeId: 'node-order',
			title: 'Does order matter?',
			kind: 'condition',
			choices: [
				{
					choiceId: 'c2',
					label: 'Order matters',
					requiredEvidence: 'Swapping elements changes the outcome',
					targetStableNodeId: 'node-perm',
					isTerminal: true
				}
			]
		});
		const leaf = makeNode({
			id: 'rev-3',
			stableNodeId: 'node-perm',
			title: 'Permutations',
			kind: 'method',
			recognitionPrompt: null,
			choices: []
		});

		const roots = findRootDecisionNodes([leaf, child, root]);
		expect(roots.map((r) => r.stableNodeId)).toEqual(['node-root']);
	});

	it('filters out questions belonging to active in-progress assessments', () => {
		const links = [
			{ id: '1', assessmentId: 'active-test' },
			{ id: '2', assessmentId: 'completed-test' },
			{ id: '3', assessmentId: null }
		];
		const filtered = filterReverseLinksForActiveAttempts(links, ['active-test']);
		expect(filtered.map((l) => l.id)).toEqual(['2', '3']);
	});

	it('formats textbook source citations cleanly', () => {
		expect(
			formatSourceCitation({
				sourceDocumentTitle: 'Grade 12 Mathematics',
				pdfPageIndex: 120,
				printedPageLabel: '114',
				chapterLabel: 'Chapter 5',
				sectionLabel: '5.2',
				itemType: 'exercise',
				exerciseLabel: 'Ex 5.2',
				questionLabel: 'Q4',
				subquestionLabel: '(b)',
				excerpt: null
			})
		).toBe('Grade 12 Mathematics · Chapter 5 · 5.2 · p. 114 · Ex 5.2 · Q4(b)');
	});
});
