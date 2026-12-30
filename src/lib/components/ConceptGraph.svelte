<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import { onMount } from 'svelte';
	import { statusLabel } from '#lib/ui.ts';
	import type { Core } from 'cytoscape';
	let {
		nodes,
		edges
	}: {
		nodes: { id: string; name: string; state: string | null }[];
		edges: {
			id: string;
			sourceConceptId: string;
			targetConceptId: string;
			relationshipType: string;
		}[];
	} = $props();
	let container: HTMLDivElement;
	let cy: Core | undefined;
	let failure = $state(false);
	onMount(() => {
		let disposed = false;
		let observer: ResizeObserver | undefined;
		import('cytoscape')
			.then(({ default: cytoscape }) => {
				if (disposed) return;
				cy = cytoscape({
					container,
					elements: [
						...nodes.map((n) => ({
							data: { id: n.id, label: `${n.name}\n${statusLabel(n.state)}` }
						})),
						...edges.map((e) => ({
							data: {
								id: e.id,
								source: e.sourceConceptId,
								target: e.targetConceptId,
								label: e.relationshipType.replaceAll('_', ' ')
							}
						}))
					],
					style: [
						{
							selector: 'node',
							style: {
								label: 'data(label)',
								'background-color': '#e5e1fc',
								color: '#504878',
								shape: 'roundrectangle',
								width: 140,
								height: 60,
								'text-valign': 'center',
								'text-wrap': 'wrap',
								'text-max-width': '125px',
								'font-size': 11
							}
						},
						{
							selector: 'edge',
							style: {
								label: 'data(label)',
								'curve-style': 'bezier',
								'target-arrow-shape': 'triangle',
								'line-color': '#c5bfdf',
								'target-arrow-color': '#c5bfdf',
								'font-size': 8,
								'text-background-color': '#fafafd',
								'text-background-opacity': 1,
								color: '#827795',
								width: 1.5
							}
						}
					],
					layout: { name: 'breadthfirst', directed: true, padding: 25 },
					minZoom: 0.3,
					maxZoom: 2,
					userZoomingEnabled: false
				});
				observer = new ResizeObserver(() => cy?.resize());
				observer.observe(container);
			})
			.catch(() => {
				if (!disposed) failure = true;
			});
		return () => {
			disposed = true;
			observer?.disconnect();
			cy?.destroy();
		};
	});
</script>

<div class="actions-row">
	<p class="help-text">
		Your concept and its immediate connections. All relationships are listed below.
	</p>
	<button class="quiet-button" onclick={() => cy?.fit(undefined, 25)}>Fit map</button>
</div>
<div
	class="graph"
	bind:this={container}
	role="img"
	aria-label="Concept connections; equivalent text list follows"
></div>
{#if failure}<p class="help-text">The visual map could not load. Use the connections below.</p>{/if}
<ul class="record-list">
	{#each edges as edge (edge)}<li>
			<span>
				<a
					class="text-link"
					href={resolve(`/concepts/${edge.sourceConceptId}` as PathnameWithSearchOrHash)}
				>
					{nodes.find((n) => n.id === edge.sourceConceptId)?.name}
				</a>
				→ {edge.relationshipType.replaceAll('_', ' ')} →
				<a
					class="text-link"
					href={resolve(`/concepts/${edge.targetConceptId}` as PathnameWithSearchOrHash)}
				>
					{nodes.find((n) => n.id === edge.targetConceptId)?.name}
				</a>
			</span>
		</li>{/each}
</ul>
