<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { form }: PageProps = $props();
</script>

<svelte:head><title>Reset password · Learnwise</title></svelte:head>
<section class="card auth-card">
	<h1>Let’s get you back in.</h1>
	<p>
		Ask your school’s support team for a password reset token. Automatic reset email delivery is not
		available yet.
	</p>
	{#if form?.message}<div class="form-error" role="alert">{form.message}</div>{/if}
	<form method="POST" class="form-stack" {@attach enhance()}>
		<label>
			Reset token<input name="token" autocomplete="off" required maxlength="43" />
		</label><label>
			New password<input
				name="password"
				type="password"
				autocomplete="new-password"
				minlength="12"
				maxlength="256"
				required
			/>
		</label>
		<p class="help-text">
			Use at least 12 characters, with uppercase, lowercase, a number, and a symbol. This signs out
			all existing sessions.
		</p>
		<button class="button">Reset password</button>
	</form>
</section>
