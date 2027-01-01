<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { modes, statusLabel } from '#lib/ui.ts';
	import ConceptGraph from '#lib/components/ConceptGraph.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let selected = $state<string>('visuals');
	let materials = $derived(data.materials.filter((m) => m.mode === selected));
</script>

<svelte:head><title>{data.concept.name} · Learnwise</title></svelte:head>
<a class="text-link" href={resolve('/chapters/[id]', { id: data.concept.chapterId })}>
	← Back to chapter
</a>
<div class="page-heading">
	<div>
		<p class="eyebrow">{data.concept.subject} · {data.concept.chapter} · {data.concept.topic}</p>
		<h1>{data.concept.name}</h1>
		<p>{data.concept.description}</p>
	</div>
	<span class="soft-tag">{statusLabel(data.concept.state)}</span>
</div>
<section class="card">
	<h2>What you’ll understand</h2>
	<ul>
		{#each data.objectives as objective (objective)}<li class="help-text">
				{objective.statement}
			</li>{/each}
	</ul>
	{#if !data.objectives.length}<p class="help-text">
			Learning objectives have not been published yet.
		</p>{/if}
</section>
<div class="tabs" aria-label="Teaching modes">
	{#each modes as mode (mode)}<button
			aria-pressed={selected === mode.id}
			onclick={() => (selected = mode.id)}
		>
			<Icon name={mode.icon} size={17} />{mode.label}
		</button>{/each}
</div>
<section class="card">
	{#if materials.length}{#each materials as material (material)}<article>
				<h2>{material.title}</h2>
				<p class="prose-text">{material.body}</p>
				{#each data.media.filter((m) => m.materialId === material.id) as media (media)}<img
						src={media.url}
						alt={media.alt ?? ''}
						loading="lazy"
						style="max-width:100%;height:auto;border-radius:12px;margin-top:20px"
					/>{/each}
			</article>{/each}
		<form method="POST" action="?/view" {@attach enhance()}>
			<input type="hidden" name="mode" value={selected} />
			<div class="actions-row">
				<button class="button secondary">Add this lesson to my history</button><a
					class="text-link"
					href={resolve('/[module]', { module: 'practice' })}
				>
					Explore practice <Icon name="arrow" size={16} />
				</a>
			</div>
		</form>{:else}<EmptyState
			title="Another perspective is on its way"
			description="Your teacher has not published content for this teaching mode yet. Try one of the other modes."
		/>{/if}{#if form?.message}<p role="status" class="help-text">{form.message}</p>{/if}
</section>
<section class="card">
	<h2>See how it connects</h2>
	{#key data.concept.id}<ConceptGraph nodes={data.nodes} edges={data.edges} />{/key}
</section>
<section class="card">
	<h2>Think it through with a tutor</h2>
	<p class="help-text">
		AI-guided explanations will be available once your school’s tutor policy and usage controls are
		connected. You can explore the approved teaching modes above now.
	</p>
</section>
