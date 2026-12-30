<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Create account · Learnwise</title></svelte:head>
<section class="card auth-card">
	<p class="eyebrow">YOUR NEXT CHAPTER</p>
	<h1>Start learning with us.</h1>
	<p>One account for your curriculum, practice, and progress.</p>
	{#if form?.message}<div class="form-error" role="alert">
			{form.message}
		</div>{/if}{#if data.signupEnabled}<form method="POST" class="form-stack" {@attach enhance()}>
			<label>
				First name<input name="firstName" autocomplete="given-name" maxlength="80" required />
			</label><label>
				Last name<input name="lastName" autocomplete="family-name" maxlength="80" required />
			</label><label>
				Display name<input name="displayName" autocomplete="nickname" maxlength="80" required />
			</label><label>
				Email<input name="email" type="email" autocomplete="email" maxlength="254" required />
			</label><label>
				Password<input
					name="password"
					type="password"
					autocomplete="new-password"
					minlength="12"
					maxlength="256"
					required
				/>
			</label>
			<p class="help-text">
				Use at least 12 characters, with uppercase, lowercase, a number, and a symbol.
			</p>
			<button class="button">Create account</button>
		</form>{:else}<div class="notice">
			Self-registration is currently unavailable. Ask your school for a student account.
		</div>{/if}
	<div class="auth-links">
		<a class="text-link" href={resolve('/login')}>Already have an account? Sign in</a>
	</div>
</section>
