<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type ExplorerData = NonNullable<PageProps['data']['explorer']>;
	type ReasoningChoice = ExplorerData['nodes'][number]['choices'][number];
	type ExplorerLocator = ExplorerData['linkedProblemsByNode'][string][number]['locator'];

	type TabMode = 'forward' | 'reverse';
	interface PathStep {
		fromStableNodeId: string;
		fromTitle: string;
		prompt: string;
		choiceLabel: string;
		requiredEvidence: string;
		targetStableNodeId: string | null;
		isTerminal: boolean;
	}

	let mode = $state<TabMode>('forward');
	let kindFilter = $state<string>('all');
	let selectedNodeId = $state<string | null>(null);
	let forwardRootOverride = $state<string | null>(null);
	let pathSteps = $state<PathStep[]>([]);

	const kinds = [
		{ id: 'all', label: 'All nodes' },
		{ id: 'principle', label: 'Principles' },
		{ id: 'condition', label: 'Conditions' },
		{ id: 'method', label: 'Methods' },
		{ id: 'constraint', label: 'Constraints' },
		{ id: 'strategy', label: 'Strategies' }
	];

	const relationLabels: Record<string, string> = {
		derived_from: 'Derived from',
		requires: 'Requires',
		tested_by: 'Tested by',
		applies_with: 'Applies with',
		refines: 'Refines',
		contrasts_with: 'Contrasts with'
	};

	let nodesByStableId = $derived(
		new Map((data.explorer?.nodes ?? []).map((node) => [node.stableNodeId, node]))
	);

	let activeForwardRootId = $derived(
		forwardRootOverride ?? data.explorer?.rootNodeIds[0] ?? data.explorer?.nodes[0]?.stableNodeId ?? null
	);

	let currentForwardNodeId = $derived(
		pathSteps.length > 0
			? pathSteps[pathSteps.length - 1].targetStableNodeId
			: activeForwardRootId
	);

	let currentForwardNode = $derived(
		currentForwardNodeId ? (nodesByStableId.get(currentForwardNodeId) ?? null) : null
	);

	let lastStep = $derived(pathSteps.length > 0 ? pathSteps[pathSteps.length - 1] : null);

	let filteredNodes = $derived(
		(data.explorer?.nodes ?? []).filter(
			(node) => kindFilter === 'all' || node.kind === kindFilter
		)
	);

	let activeReverseNodeId = $derived(
		selectedNodeId ??
			(data.initialNodeId && nodesByStableId.has(data.initialNodeId)
				? data.initialNodeId
				: null) ??
			filteredNodes[0]?.stableNodeId ??
			data.explorer?.nodes[0]?.stableNodeId ??
			null
	);

	let activeReverseNode = $derived(
		activeReverseNodeId ? (nodesByStableId.get(activeReverseNodeId) ?? null) : null
	);

	let relatedEdges = $derived(
		activeReverseNode
			? (data.explorer?.relationships ?? []).filter(
					(rel) =>
						rel.sourceStableNodeId === activeReverseNode.stableNodeId ||
						rel.targetStableNodeId === activeReverseNode.stableNodeId
				)
			: []
	);

	let linkedProblems = $derived(
		activeReverseNode
			? (data.explorer?.linkedProblemsByNode[activeReverseNode.stableNodeId] ?? [])
			: []
	);

	function chooseBranch(choice: ReasoningChoice) {
		if (!currentForwardNode) return;
		pathSteps = [
			...pathSteps,
			{
				fromStableNodeId: currentForwardNode.stableNodeId,
				fromTitle: currentForwardNode.title,
				prompt: currentForwardNode.recognitionPrompt ?? currentForwardNode.title,
				choiceLabel: choice.label,
				requiredEvidence: choice.requiredEvidence,
				targetStableNodeId: choice.targetStableNodeId,
				isTerminal: choice.isTerminal
			}
		];
	}

	function stepBack() {
		pathSteps = pathSteps.slice(0, -1);
	}

	function resetForward(rootId?: string) {
		if (rootId) forwardRootOverride = rootId;
		pathSteps = [];
	}

	function inspectNode(stableNodeId: string) {
		selectedNodeId = stableNodeId;
		kindFilter = 'all';
		mode = 'reverse';
	}

	function formatCitation(locator: ExplorerLocator | null): string {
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
</script>

<svelte:head><title>Reasoning explorer · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">MATHEMATICAL REASONING NETWORK</p>
		<h1>Reasoning Explorer</h1>
		<p>
			Recognize which method fits a problem from its conditions, or inspect any reasoning node to
			see linked textbook examples.
		</p>
	</div>
	{#if data.explorer?.selectedModel}<span class="soft-tag">
			v{data.explorer.selectedModel.versionNumber} · Published model
		</span>{/if}
</div>

{#if !data.student}
	<section class="card">
		<EmptyState
			title="Your reasoning explorer is personal"
			description="Sign in to explore published mathematical reasoning networks for your enrolled courses."
			href="/login"
			action="Sign in"
			icon="branch"
		/>
	</section>
{:else if !data.explorer || !data.explorer.selectedModel || !data.explorer.nodes.length}
	<section class="card">
		<EmptyState
			title="No published reasoning models yet"
			description="When your curriculum team or teacher publishes a Mathematical Reasoning Network for your enrolled classes, it will appear here."
			href="/curriculum"
			action="Back to curriculum"
			icon="branch"
		/>
	</section>
{:else}
	{#if data.explorer.models.length > 1}
		<section class="card">
			<h2>Published reasoning models</h2>
			<div class="tabs" aria-label="Reasoning models">
				{#each data.explorer.models as model (model.id)}<a
						class="button secondary"
						aria-current={model.id === data.explorer.selectedModel.id ? 'page' : undefined}
						href={resolve(`/reasoning?model=${model.id}` as PathnameWithSearchOrHash)}
						onclick={() => {
							pathSteps = [];
							forwardRootOverride = null;
							selectedNodeId = null;
						}}
					>
						{model.title} (v{model.versionNumber})
					</a>{/each}
			</div>
		</section>
	{/if}

	<section class="card">
		<div class="section-heading">
			<div>
				<h2>{data.explorer.selectedModel.title}</h2>
				{#if data.explorer.selectedModel.description}<p>
						{data.explorer.selectedModel.description}
					</p>{/if}
			</div>
			<span class="status-tag">{data.explorer.nodes.length} approved nodes</span>
		</div>
		<div class="tabs" role="tablist" aria-label="Explorer mode">
			<button
				type="button"
				role="tab"
				aria-selected={mode === 'forward'}
				aria-pressed={mode === 'forward'}
				onclick={() => (mode = 'forward')}
			>
				<Icon name="branch" size={16} /> Forward recognition (Problem → Reasoning)
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={mode === 'reverse'}
				aria-pressed={mode === 'reverse'}
				onclick={() => (mode = 'reverse')}
			>
				<Icon name="book" size={16} /> Reverse lookup (Concept → Problems)
			</button>
		</div>
	</section>

	{#if mode === 'forward'}
		<div class="dashboard-grid">
			<section class="card">
				<div class="section-heading">
					<div>
						<span class="soft-tag">Forward recognition</span>
						<h2 style="margin-top:8px">Follow the problem’s conditions</h2>
					</div>
					<div style="display:flex;gap:8px">
						{#if pathSteps.length > 0}<button
								type="button"
								class="quiet-button"
								onclick={stepBack}
							>
								Step back
							</button>
							<button type="button" class="quiet-button" onclick={() => resetForward()}>
								Start over
							</button>{/if}
					</div>
				</div>

				{#if data.explorer.rootNodeIds.length > 1 && pathSteps.length === 0}
					<div class="tabs" aria-label="Starting principles">
						{#each data.explorer.rootNodeIds as rootId (rootId)}
							{@const rootNode = nodesByStableId.get(rootId)}
							{#if rootNode}<button
									type="button"
									aria-pressed={activeForwardRootId === rootId}
									onclick={() => resetForward(rootId)}
								>
									{rootNode.title}
								</button>{/if}
						{/each}
					</div>
				{/if}

				{#if currentForwardNode}
					<div class="node-meta" style="margin-top:16px">
						<span class="status-tag">{currentForwardNode.kind}</span>
						<code class="stable-id">{currentForwardNode.stableNodeId}</code>
					</div>
					<h3 style="margin-top:10px;font-size:18px">{currentForwardNode.title}</h3>
					<p class="help-text" style="margin-top:6px">{currentForwardNode.definition}</p>

					{#if !lastStep?.isTerminal && currentForwardNode.recognitionPrompt && currentForwardNode.choices.length > 0}
						<div class="notice" style="margin-top:16px">
							<div>
								<strong>Check this condition</strong>
								<p>{currentForwardNode.recognitionPrompt}</p>
							</div>
						</div>
						<div class="choice-grid">
							{#each currentForwardNode.choices as choice (choice.choiceId)}<button
									type="button"
									class="choice-card"
									onclick={() => chooseBranch(choice)}
								>
									<strong>{choice.label}</strong>
									<small>Why this applies: {choice.requiredEvidence}</small>
								</button>{/each}
						</div>
					{:else}
						<div class="form-success" style="margin-top:16px">
							<strong>Reasoning match reached: {currentForwardNode.title}</strong>
							<p style="color:#16733a;margin-top:6px;font-size:12px">
								Inspect the reference card below to verify when this node applies, when it does not,
								and which textbook examples use it.
							</p>
						</div>
						{#if currentForwardNode.appliesWhen.length}
							<div style="margin-top:14px">
								<h3>Applies when</h3>
								<ul class="record-list">
									{#each currentForwardNode.appliesWhen as item (item)}<li>
											<span>{item}</span>
										</li>{/each}
								</ul>
							</div>
						{/if}
						<div class="actions-row">
							<button
								type="button"
								class="button"
								onclick={() => inspectNode(currentForwardNode.stableNodeId)}
							>
								View reference card & linked examples →
							</button>
							<button type="button" class="button secondary" onclick={() => resetForward()}>
								Try another problem
							</button>
						</div>
					{/if}
				{:else}
					<EmptyState
						title="Decision tree prompts not authored yet"
						description="Switch to Reverse lookup to browse the approved reasoning nodes and their linked textbook examples."
						icon="branch"
					/>
				{/if}
			</section>

			<section class="card">
				<h2>Your reasoning path</h2>
				<p class="help-text">Each branch explains why a condition leads to the next idea.</p>
				{#if pathSteps.length}
					<ol class="reasoning-path">
						{#each pathSteps as step, idx (`${step.fromStableNodeId}-${idx}`)}<li>
								<span class="status-tag">Step {idx + 1} · {step.fromTitle}</span>
								<p style="margin-top:6px;font-size:12px"><strong>{step.choiceLabel}</strong></p>
								<p class="help-text">{step.requiredEvidence}</p>
								<button
									type="button"
									class="text-link"
									style="border:0;background:transparent;padding:4px 0"
									onclick={() => inspectNode(step.fromStableNodeId)}
								>
									Inspect {step.fromTitle} →
								</button>
							</li>{/each}
					</ol>
				{:else}
					<EmptyState
						title="Choose your first branch"
						description="Select the condition that matches your problem to trace from fundamental principles to a method or strategy."
						icon="spark"
					/>
				{/if}
			</section>
		</div>
	{:else}
		<div class="dashboard-grid">
			<section class="card">
				<h2>Reasoning nodes</h2>
				<p class="help-text">Select any node to open its reference card and linked problems.</p>
				<div class="tabs" aria-label="Filter by node kind">
					{#each kinds as k (k.id)}<button
							type="button"
							aria-pressed={kindFilter === k.id}
							onclick={() => (kindFilter = k.id)}
						>
							{k.label}
						</button>{/each}
				</div>
				<div class="node-list">
					{#each filteredNodes as node (node.id)}<button
							type="button"
							class={['node-list-item', { selected: activeReverseNode?.stableNodeId === node.stableNodeId }]}
							onclick={() => (selectedNodeId = node.stableNodeId)}
						>
							<div>
								<strong>{node.title}</strong>
								<small>{node.kind} · {node.stableNodeId}</small>
							</div>
							<span class="status-tag">
								{(data.explorer.linkedProblemsByNode[node.stableNodeId] ?? []).length} examples
							</span>
						</button>{/each}
				</div>
			</section>

			<section class="card">
				{#if activeReverseNode}
					<div class="node-meta">
						<span class="status-tag">{activeReverseNode.kind}</span>
						<code class="stable-id">{activeReverseNode.stableNodeId}</code>
						<span class="soft-tag">{activeReverseNode.revisionLabel}</span>
					</div>
					<h2 style="margin-top:12px;font-size:20px">{activeReverseNode.title}</h2>
					<p class="prose-text" style="margin-top:10px">{activeReverseNode.definition}</p>

					{#if activeReverseNode.appliesWhen.length}
						<div style="margin-top:18px">
							<h3>Applies when</h3>
							<ul class="record-list">
								{#each activeReverseNode.appliesWhen as item (item)}<li>
										<span>{item}</span>
									</li>{/each}
							</ul>
						</div>
					{/if}

					{#if activeReverseNode.doesNotApplyWhen.length}
						<div style="margin-top:18px">
							<h3>Does not apply when</h3>
							<ul class="record-list">
								{#each activeReverseNode.doesNotApplyWhen as item (item)}<li>
										<span>{item}</span>
									</li>{/each}
							</ul>
						</div>
					{/if}

					{#if relatedEdges.length}
						<div style="margin-top:18px">
							<h3>Related reasoning nodes</h3>
							<ul class="record-list">
								{#each relatedEdges as edge (edge.id)}
									{@const otherId =
										edge.sourceStableNodeId === activeReverseNode.stableNodeId
											? edge.targetStableNodeId
											: edge.sourceStableNodeId}
									{@const otherNode = nodesByStableId.get(otherId)}
									<li>
										<div>
											<span class="status-tag">
												{relationLabels[edge.relationshipType] ?? edge.relationshipType}
											</span>
											{#if edge.notes}<p class="help-text" style="margin-top:4px">
													{edge.notes}
												</p>{/if}
										</div>
										<button
											type="button"
											class="text-link"
											style="border:0;background:transparent;padding:4px 0"
											onclick={() => inspectNode(otherId)}
										>
											{otherNode?.title ?? otherId} →
										</button>
									</li>
								{/each}
							</ul>
						</div>
					{/if}

					<div style="margin-top:24px">
						<h3>Linked textbook examples & questions</h3>
						<p class="help-text">
							Approved problems classified under this reasoning node. Active assessment answer keys
							are never shown here.
						</p>
						{#if linkedProblems.length}
							<div class="feedback-list">
								{#each linkedProblems as prob (`${prob.reportId}-${prob.questionId}`)}<article
										class="feedback-item"
									>
										<div class="node-meta">
											<span class="citation-badge">{formatCitation(prob.locator)}</span>
											<span class="status-tag">{prob.coverageStatus.replaceAll('_', ' ')}</span>
										</div>
										<p class="prose-text" style="margin-top:8px">
											{prob.locator?.excerpt ?? prob.prompt}
										</p>
										{#if prob.justification}<p class="help-text" style="margin-top:8px">
												<strong>Why this node applies:</strong>
												{prob.justification}
											</p>{/if}
									</article>{/each}
							</div>
						{:else}
							<EmptyState
								title="No approved examples linked yet"
								description="Verified textbook examples and practice problems for this node will appear here once approved."
								icon="book"
							/>
						{/if}
					</div>
				{:else}
					<EmptyState
						title="Select a reasoning node"
						description="Choose any node from the list to inspect its definition, boundaries, and linked problems."
						icon="book"
					/>
				{/if}
			</section>
		</div>
	{/if}
{/if}
