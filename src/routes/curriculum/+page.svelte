<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { statusLabel } from '#lib/ui.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let search = $state('');
	let subject = $state('');
	let subjects = $derived([...new Set(data.concepts.map((c) => c.subject))]);
	let filtered = $derived(
		data.concepts.filter(
			(c) =>
				(!subject || c.subject === subject) &&
				`${c.name} ${c.chapter} ${c.topic} ${c.curriculum} ${c.level}`
					.toLowerCase()
					.includes(search.toLowerCase())
		)
	);
</script>

<svelte:head><title>Explore curriculum · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">FOLLOW THE CONNECTIONS</p>
		<h1>A world of ideas, one concept at a time.</h1>
		<p>Explore your subjects and find your next moment of understanding.</p>
	</div>
</div>
{#if !data.student}<section class="card">
		<EmptyState
			title="Your curriculum is waiting"
			description="Sign in to explore the published lessons assigned to your classrooms."
			href="/login"
			action="Sign in"
		/>
	</section>{:else if !data.concepts.length}<section class="card">
		<EmptyState
			title="No assigned concepts yet"
			description="Ask your teacher about your classroom enrollment and published curriculum."
		/>
	</section>{:else}<div class="filter-row">
		<label>
			Find a concept<input
				type="search"
				bind:value={search}
				placeholder="Search concepts, topics, or chapters"
			/>
		</label><label>
			Subject<select bind:value={subject}>
				<option value="">All subjects</option>{#each subjects as item (item)}<option>
						{item}
					</option>{/each}
			</select>
		</label>
	</div>
	<p class="help-text" aria-live="polite">{filtered.length} concepts</p>
	<div class="concept-grid">
		{#each filtered as concept (concept)}<a
				class="concept-card"
				href={resolve(`/concepts/${concept.id}` as PathnameWithSearchOrHash)}
			>
				<span class="status-tag">{statusLabel(concept.state)}</span>
				<h2>{concept.name}</h2>
				<p>{concept.description}</p>
				<small>
					{concept.curriculum} → {concept.subject} → {concept.level}<br />{concept.chapter} → {concept.topic}
				</small>
				<div class="actions-row">
					<span class="help-text">{concept.minutes} min</span><Icon name="arrow" />
				</div>
			</a>{/each}
	</div>
	{#if !filtered.length}<EmptyState
			title="No matching concepts"
			description="Try a different search or select all subjects."
		/>{/if}{/if}
