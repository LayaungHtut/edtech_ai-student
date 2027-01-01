<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head><title>Choose your learning path · Learnwise</title></svelte:head>
<nav class="actions-row" aria-label="Breadcrumb">
	<a class="text-link" href={resolve('/')}>Home</a>
	<a class="text-link" href={resolve('/curriculum')}>Grades</a>
	{#if data.grade}<a
			class="text-link"
			href={resolve(`/curriculum?level=${data.grade.id}` as PathnameWithSearchOrHash)}
		>
			{data.grade.name}
		</a>{/if}
	{#if data.subject}<span aria-current="page">{data.subject.name}</span>{/if}
</nav>
<div class="page-heading">
	<div>
		<p class="eyebrow">ONE CHAPTER AT A TIME</p>
		<h1>{data.subject ? data.subject.name : data.grade ? data.grade.name : 'Choose your grade'}</h1>
		<p>
			{data.subject
				? 'Choose a chapter to explore its concepts, derivations, and first principle.'
				: data.grade
					? 'Choose the subject you want to learn.'
					: 'Start with a grade, then choose a subject and chapter.'}
		</p>
	</div>
</div>
{#if !data.student}
	<section class="card">
		<EmptyState
			title="Your curriculum is waiting"
			description="Sign in to explore the published lessons assigned to your classrooms."
			href="/login"
			action="Sign in"
		/>
	</section>
{:else if !data.grades.length}
	<section class="card">
		<EmptyState
			title="No assigned chapters yet"
			description="Ask your teacher about classroom enrollment and published curriculum."
		/>
	</section>
{:else}
	<div class="concept-grid">
		{#if data.subject}
			{#each data.subject.chapters as chapter (chapter.id)}
				<a class="concept-card" href={resolve('/chapters/[id]', { id: chapter.id })}>
					<span class="soft-tag">Learn → Practice → Maze</span>
					<h2>{chapter.name}</h2>
					<p>Understand the ideas and learn how to apply them.</p>
					<span class="text-link">Open chapter →</span>
				</a>
			{/each}
		{:else if data.grade}
			{#each data.grade.subjects as subject (subject.id)}
				<a
					class="concept-card"
					href={resolve(
						`/curriculum?level=${data.grade.id}&subject=${subject.id}` as PathnameWithSearchOrHash
					)}
				>
					<small>{subject.curriculum}</small>
					<h2>{subject.name}</h2>
					<p>{subject.chapters.length} chapters available</p>
					<span class="text-link">Choose a chapter →</span>
				</a>
			{/each}
		{:else}
			{#each data.grades as grade (grade.id)}
				<a
					class="concept-card"
					href={resolve(`/curriculum?level=${grade.id}` as PathnameWithSearchOrHash)}
				>
					<h2>{grade.name}</h2>
					<p>{grade.subjects.length} subjects available</p>
					<span class="text-link">Choose a subject →</span>
				</a>
			{/each}
		{/if}
	</div>
{/if}
