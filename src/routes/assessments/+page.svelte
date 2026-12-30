<script lang="ts">
	import { enhance } from '$app/forms';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { dateLabel } from '#lib/ui.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head><title>Assessments · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">FIND OUT WHAT YOU UNDERSTAND</p>
		<h1>A check-in, not a judgment.</h1>
		<p>Every answer helps reveal your next learning step.</p>
	</div>
</div>
{#if !data.student}<section class="card">
		<EmptyState
			title="Your assessments are personal"
			description="Sign in to see the assessments assigned to you."
			href="/login"
			action="Sign in"
			icon="check"
		/>
	</section>{:else if !data.assignments.length}<section class="card">
		<EmptyState
			title="No assessments assigned yet"
			description="Your teacher’s published assignments will appear here."
			icon="check"
		/>
	</section>{:else}<div class="concept-grid">
		{#each data.assignments as assignment (assignment)}<section class="concept-card">
				<span class="status-tag">{assignment.type.replaceAll('_', ' ')}</span>
				<h2>{assignment.title}</h2>
				<p>
					{assignment.minutes ? `${assignment.minutes} minutes` : 'Untimed'} · {assignment.status}
				</p>
				<p>
					{assignment.availableFrom
						? `Available ${dateLabel(assignment.availableFrom)}`
						: 'Available when open'}<br />{assignment.dueAt
						? `Due ${dateLabel(assignment.dueAt)}`
						: 'No deadline'}
				</p>
				<form method="POST" action="?/start" {@attach enhance()}>
					<input type="hidden" name="assignmentId" value={assignment.id} /><button
						class="button"
						disabled={assignment.status !== 'open'}
					>
						Start or resume
					</button>
				</form>
			</section>{/each}
	</div>{/if}
