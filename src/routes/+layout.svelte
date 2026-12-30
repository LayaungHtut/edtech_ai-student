<script lang="ts">
	import { resolve } from '$app/paths';
	import './layout.css';
	import '@fontsource/inter/400.css';
	import '@fontsource/inter/500.css';
	import '@fontsource/inter/600.css';
	import '@fontsource/inter/700.css';
	import '@fontsource/jetbrains-mono/500.css';
	import { page } from '$app/state';
	import { navigation } from '#lib/ui.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { LayoutProps } from './$types';
	let { children, data }: LayoutProps = $props();
	let menuOpen = $state(false);
</script>

<svelte:head>
	<meta name="theme-color" content="#4f46e5" /><meta
		name="description"
		content="Your space to understand, practice, and remember. Curriculum-based learning built around you."
	/>
</svelte:head>
<a class="skip-link" href="#main">Skip to content</a>
<div class="app-shell">
	<aside class={{ open: menuOpen }} aria-label="Sidebar">
		<a class="brand" href={resolve('/')} onclick={() => (menuOpen = false)}>
			<span class="brand-mark"><Icon name="book" size={23} /></span>learn<span class="brand-dot">
				wise
			</span>
		</a>
		<div class="workspace-label">YOUR LEARNING SPACE</div>
		<nav aria-label="Main navigation">
			{#each navigation as item (item)}<a
					href={resolve(item.href)}
					aria-current={page.url.pathname === item.href ? 'page' : undefined}
					onclick={() => (menuOpen = false)}
				>
					<Icon name={item.icon} /><span>{item.label}</span>
				</a>{/each}
		</nav>
		<div class="sidebar-note">
			<span class="tiny-label">A LITTLE, EVERY DAY</span>
			<p>Understanding grows<br />one question at a time.</p>
			<span class="sprout" aria-hidden="true">✧</span>
		</div>
		<a class="profile-link" href={resolve('/profile')} onclick={() => (menuOpen = false)}>
			<span class="avatar">{data.student?.displayName.charAt(0).toUpperCase() ?? 'L'}</span><span>
				<strong>{data.student?.displayName ?? 'Your learning journey'}</strong><small>
					{data.student ? 'Profile & settings' : 'Sign in to get started'}
				</small>
			</span><Icon name="arrow" size={16} />
		</a>
	</aside>
	<div class="main-column">
		<header class="topbar">
			<div class="topbar-left">
				<button
					class="icon-button mobile-menu"
					aria-label="Toggle navigation"
					aria-expanded={menuOpen}
					onclick={() => (menuOpen = !menuOpen)}
				>
					<Icon name="menu" />
				</button><span>Student workspace</span><span>/</span><strong>
					{navigation.find((n) => n.href === page.url.pathname)?.label ?? 'Your journey'}
				</strong>
			</div>
			<div class="topbar-actions">
				<a
					class="icon-button"
					href={resolve('/[module]', { module: 'notifications' })}
					aria-label="Notifications"
				>
					<Icon name="bell" />
				</a>{#if data.student}<form method="POST" action="/logout">
						<button class="quiet-button">Sign out</button>
					</form>{:else}<a class="button small" href={resolve('/login')}>
						Sign in <Icon name="arrow" size={16} />
					</a>{/if}
			</div>
		</header>
		<main id="main" tabindex="-1">{@render children()}</main>
		<footer>Learn with curiosity. Progress at your pace.<span>Learnwise · Student</span></footer>
	</div>
</div>
