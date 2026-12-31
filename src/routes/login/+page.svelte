<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let busy = $state(false);
	let showPassword = $state(false);
</script>

<svelte:head><title>Sign in · Learnwise</title></svelte:head>
<section class="card auth-card">
	<p class="eyebrow">WELCOME TO YOUR LEARNING SPACE</p>
	<h1>Good to see you.</h1>
	<p>Sign in to pick up where your curiosity left off.</p>
	{#if !data.configured}<div class="notice">
			Account services are not connected yet. Please try again later.
		</div>{/if}{#if form?.message}<div class="form-error" role="alert">{form.message}</div>{/if}
	<form
		method="POST"
		class="form-stack"
		{@attach enhance(() => {
			busy = true;
			return async ({ update }) => {
				await update();
				busy = false;
			};
		})}
	>
		<label>
			Email address<input
				name="email"
				type="email"
				autocomplete="email"
				required
				maxlength="254"
				placeholder="you@example.com"
			/>
		</label>
		<div class="password-field">
			<label for="login-password">Password</label>
			<div class="password-controls">
				<input
					id="login-password"
					name="password"
					type={showPassword ? 'text' : 'password'}
					autocomplete="current-password"
					required
					maxlength="256"
				/>
				<button
					type="button"
					class="text-link"
					aria-controls="login-password"
					onclick={() => (showPassword = !showPassword)}
				>
					{showPassword ? 'Hide password' : 'Show password'}
				</button>
			</div>
		</div>
		<button class="button" disabled={busy || !data.configured}>
			{busy ? 'Signing in…' : 'Sign in'}
		</button>
	</form>
	<div class="auth-links">
		<a class="text-link" href={resolve('/register')}>Create an account</a><a
			class="text-link"
			href={resolve('/reset-password')}
		>
			Forgot password?
		</a>
	</div>
</section>

<style>
	.password-field {
		display: grid;
		gap: 0.5rem;
	}
	.password-controls {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.password-controls input {
		flex: 1;
		min-width: 0;
	}
	.password-controls button {
		min-height: 44px;
		flex-shrink: 0;
	}
</style>
