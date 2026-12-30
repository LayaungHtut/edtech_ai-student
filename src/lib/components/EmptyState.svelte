<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	let {
		title,
		description,
		icon = 'book',
		href,
		action
	}: {
		title: string;
		description: string;
		icon?: string;
		href?: string;
		action?: string;
	} = $props();
</script>

<div class="empty-state">
	<span class="empty-icon"><Icon name={icon} size={26} /></span>
	<h3>{title}</h3>
	<p>{description}</p>
	{#if href && action}<a class="text-link" href={resolve(href)}>
			{action}
			<Icon name="arrow" size={16} />
		</a>{/if}
</div>
