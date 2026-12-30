<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Profile & settings · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">MAKE YOURSELF AT HOME</p>
		<h1>Profile & settings</h1>
		<p>Your account, your preferences.</p>
	</div>
</div>
{#if form?.message}<div class="notice" role="status">{form.message}</div>{/if}
<div class="dashboard-grid">
	<section class="card">
		<h2>Your profile</h2>
		<form method="POST" action="?/profile" class="form-stack" {@attach enhance()}>
			<label>
				First name<input
					name="firstName"
					value={data.profile?.firstName ?? ''}
					autocomplete="given-name"
					required
					maxlength="80"
				/>
			</label><label>
				Last name<input
					name="lastName"
					value={data.profile?.lastName ?? ''}
					autocomplete="family-name"
					required
					maxlength="80"
				/>
			</label><label>
				Display name<input
					name="displayName"
					value={data.profile?.displayName ?? ''}
					autocomplete="nickname"
					required
					maxlength="80"
				/>
			</label><button class="button">Save profile</button>
		</form>
	</section>
	<section class="card">
		<h2>Change password</h2>
		<p class="help-text">Changing your password signs you out of every device and application.</p>
		<form method="POST" action="?/password" class="form-stack" {@attach enhance()}>
			<label>
				Current password<input
					name="currentPassword"
					type="password"
					autocomplete="current-password"
					required
					maxlength="256"
				/>
			</label><label>
				New password<input
					name="newPassword"
					type="password"
					autocomplete="new-password"
					minlength="12"
					maxlength="256"
					required
				/>
			</label>
			<p class="help-text">
				At least 12 characters, including uppercase, lowercase, a number, and a symbol.
			</p>
			<button class="button secondary">Change password & sign out</button>
		</form>
	</section>
</div>
