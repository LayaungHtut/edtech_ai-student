<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let selectedMode = $state('visuals');
	const stages = [
		{ id: 'visuals', label: '1. Basic concepts & visuals' },
		{ id: 'derivation', label: '2. Derivation: why it works' },
		{ id: 'step_by_step', label: '3. First principle' },
		{ id: 'example_problems', label: '4. Worked examples' },
		{ id: 'real_life_examples', label: 'Real-life connections' }
	];
	let materials = $derived(data.detail.materials.filter((item) => item.mode === selectedMode));
</script>

<svelte:head><title>{data.detail.concept.chapter} · Learnwise</title></svelte:head>
<nav class="actions-row" aria-label="Breadcrumb">
	<a class="text-link" href={resolve('/curriculum')}>Grades</a>
	<a
		class="text-link"
		href={resolve(`/curriculum?level=${data.detail.concept.levelId}` as PathnameWithSearchOrHash)}
	>
		{data.detail.concept.level}
	</a>
	<a
		class="text-link"
		href={resolve(
			`/curriculum?level=${data.detail.concept.levelId}&subject=${data.detail.concept.subjectId}` as PathnameWithSearchOrHash
		)}
	>
		{data.detail.concept.subject}
	</a>
	<span aria-current="page">{data.detail.concept.chapter}</span>
</nav>
<div class="page-heading">
	<div>
		<p class="eyebrow">UNDERSTAND → APPLY → CHALLENGE YOURSELF</p>
		<h1>{data.detail.concept.chapter}</h1>
		<p>Start with the ideas, discover why they work, then learn a method you can apply.</p>
	</div>
</div>
<section class="card">
	<h2>Concepts in this chapter</h2>
	<div class="tabs" aria-label="Chapter concepts">
		{#each data.concepts as concept (concept.id)}<a
				class="button secondary"
				aria-current={concept.id === data.detail.concept.id ? 'page' : undefined}
				href={resolve(
					`/chapters/${concept.chapterId}?concept=${concept.id}` as PathnameWithSearchOrHash
				)}
			>
				{concept.name}
			</a>{/each}
	</div>
</section>
<section class="card">
	<h2>{data.detail.concept.name}</h2>
	<p class="help-text">{data.detail.concept.description}</p>
	{#if data.detail.objectives.length}<h3>What you’ll understand</h3>
		<ul>
			{#each data.detail.objectives as objective (objective.id)}<li>
					{objective.statement}
				</li>{/each}
		</ul>{/if}
	<div class="tabs" aria-label="Learning stages">
		{#each stages as stage (stage.id)}<button
				aria-pressed={selectedMode === stage.id}
				onclick={() => (selectedMode = stage.id)}
			>
				{stage.label}
			</button>{/each}
	</div>
	{#if selectedMode === 'step_by_step'}<p class="help-text">
			First principle: the general method, when to use it, and its limits. Different types of
			problems may need different methods.
		</p>{/if}
	{#each materials as material (material.id)}<article>
			<div class="section-heading">
				<h3>{material.title}</h3>
				{#if material.sourceScope === 'teacher'}<span class="status-tag">Class lecture</span>{/if}
			</div>
			<p class="prose-text">{material.body}</p>
			{#each data.detail.media.filter((item) => item.materialId === material.id) as media (media.id)}<img
					src={media.url}
					alt={media.alt || material.title}
					loading="lazy"
				/>{/each}
		</article>{/each}
	{#if !materials.length}<EmptyState
			title="This lesson is being prepared"
			description="Your teacher has not published this learning stage yet. You can explore another stage or concept."
		/>{/if}
	<a class="text-link" href={resolve('/concepts/[id]', { id: data.detail.concept.id })}>
		Explore the concept map and record this lesson →
	</a>
</section>
<div class="dashboard-grid">
	<section class="card">
		{#if data.progression.available && data.progression.foundation}
			{@const foundation = data.progression.foundation}
			<span class="soft-tag">
				{foundation.passed ? 'Foundation passed' : 'Next: Foundation test'}
			</span>
			<h2>{foundation.title}</h2>
			<p>
				Practice the chapter’s core ideas with MCQs, then review explanations and worked solutions
				for mistakes.
			</p>
			<p class="help-text">
				Pass mark: {foundation.passThresholdPct}% ·
				{foundation.timeLimitMinutes ? `${foundation.timeLimitMinutes} min` : 'Untimed'} ·
				{foundation.maxAttempts !== null
					? `${foundation.attemptsUsed} / ${foundation.maxAttempts} attempts`
					: `${foundation.attemptsUsed} attempts taken`}
				{#if foundation.bestScorePct !== null}· Best: {foundation.bestScorePct}%{/if}
			</p>
			{#if foundation.blockReason}<p class="help-text">{foundation.blockReason}</p>{/if}
			<div class="actions-row">
				<form method="POST" action="?/startFoundation" {@attach enhance()}>
					<button class="button" disabled={!foundation.canStartOrResume}>
						{foundation.activeAttemptId
							? 'Resume Foundation test'
							: foundation.attemptsUsed > 0
								? 'Retry Foundation test'
								: 'Start Foundation test'}
					</button>
				</form>
				{#if foundation.latestFinalizedAttemptId}<a
						class="text-link"
						href={resolve('/assessments/attempts/[id]', {
							id: foundation.latestFinalizedAttemptId
						})}
					>
						Review last attempt →
					</a>{/if}
			</div>
		{:else}
			<span class="soft-tag">Next: Foundation test</span>
			<h2>Check your general understanding</h2>
			<p>
				Practice the chapter’s core ideas with MCQs, then review explanations and worked solutions
				for mistakes.
			</p>
			<p class="help-text">
				{data.progression.availabilityReason ??
					'Your teacher has not connected a published foundation test for this chapter yet.'}
			</p>
			<button class="button" disabled>Foundation test unavailable</button>
		{/if}
	</section>
	<section class="card">
		{#if data.progression.available && data.progression.maze}
			{@const maze = data.progression.maze}
			<span class="soft-tag">{maze.unlocked ? 'Unlocked' : 'Locked'}</span>
			<h2>{maze.title}</h2>
			<p>
				More challenging MCQs that apply this chapter’s ideas, with explanations and worked
				solutions after submission.
			</p>
			<p class="help-text">
				{maze.unlockReason}
				{#if maze.bestScorePct !== null}· Best: {maze.bestScorePct}%{/if}
			</p>
			{#if maze.blockReason && maze.unlocked}<p class="help-text">{maze.blockReason}</p>{/if}
			<div class="actions-row">
				<form method="POST" action="?/startMaze" {@attach enhance()}>
					<button class="button secondary" disabled={!maze.canStartOrResume}>
						{!maze.unlocked
							? 'Maze locked'
							: maze.activeAttemptId
								? 'Resume Maze'
								: maze.attemptsUsed > 0
									? 'Retry Maze'
									: 'Start Maze'}
					</button>
				</form>
				{#if maze.latestFinalizedAttemptId}<a
						class="text-link"
						href={resolve('/assessments/attempts/[id]', { id: maze.latestFinalizedAttemptId })}
					>
						Review last Maze →
					</a>{/if}
			</div>
		{:else}
			<span class="soft-tag">Locked</span>
			<h2>Maze</h2>
			<p>
				More challenging MCQs that apply this chapter’s ideas, with explanations and worked
				solutions after submission.
			</p>
			<p class="help-text">
				Maze will become available after the chapter tests are connected and you pass the foundation
				test.
			</p>
			<button class="button secondary" disabled>Maze locked</button>
		{/if}
	</section>
</div>
<section class="card" style="margin-top:24px">
	<span class="soft-tag">Mathematical Reasoning Network</span>
	<h2>Explore how to recognize the right method</h2>
	<p class="help-text">
		Walk through the forward decision tree from problem conditions to the right strategy, or browse
		any reasoning node to see linked textbook examples.
	</p>
	<div class="actions-row">
		<a
			class="button secondary"
			href={resolve(
				`/reasoning?subject=${data.detail.concept.subjectId}` as PathnameWithSearchOrHash
			)}
		>
			Open Reasoning Explorer →
		</a>
	</div>
</section>

<style>
	article img {
		max-width: 100%;
		height: auto;
		border-radius: 12px;
	}
	article {
		margin-block: 1.5rem;
	}
</style>
