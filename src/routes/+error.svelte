<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
</script>

<svelte:head><title>Let’s get you back on track · Learnwise</title></svelte:head>
<section class="card auth-card">
	<p class="eyebrow">{page.status}</p>
	<h1>Let’s get you back on track.</h1>
	<p>{page.error?.message ?? 'This page is temporarily unavailable.'}</p>
	<a class="button" href={resolve('/')}>Back to my learning</a>
</section>
