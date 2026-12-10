<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>{data.user ? 'Account' : 'Log in'} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	{#if data.user}
		<h1 class="page-title">Logged in</h1>
		<p>
			You're logged in as <strong>{data.user}</strong>{#if data.botName}
				<span class="muted"> (via bot password {data.botName})</span>{/if}. Edits you make here are
			saved under your Fandom account.
		</p>
		<form method="post" action="?/logout">
			<button class="btn">Log out</button>
		</form>
	{:else}
		<h1 class="page-title">Log in</h1>
		<p class="muted">
			Fandom doesn't let other apps use your normal password, so FanFront logs in with a
			<strong>bot password</strong>: a separate login made just for this app, which you can limit
			and revoke at any time.
		</p>

		<ol class="steps">
			<li>
				Open <a href="https://community.fandom.com/wiki/Special:BotPasswords" target="_blank" rel="noopener noreferrer">Special:BotPasswords</a> on Fandom and sign in there.
			</li>
			<li>Make a bot name such as <code>fanfront</code>.</li>
			<li>
				Tick <em>Basic rights</em>, <em>Edit existing pages</em> and <em>Create, edit, and move pages</em>
				(add more if you need them), then press Create.
			</li>
			<li>Fandom shows a login like <code>YourName@fanfront</code> and a password. Enter both below.</li>
		</ol>

		{#if form?.error}
			<p class="notice error">{form.error}</p>
		{/if}

		<form
			method="post"
			action="?/login"
			class="form"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update({ reset: false });
					busy = false;
				};
			}}
		>
			<label>
				<span>Bot login</span>
				<input class="input" name="name" placeholder="YourName@fanfront" value={form?.name ?? ''} autocomplete="username" required />
			</label>
			<label>
				<span>Bot password</span>
				<input class="input" name="password" type="password" autocomplete="current-password" required />
			</label>
			<button class="btn primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
		</form>
		<p class="muted small">
			The password stays on the FanFront server (in memory only, never on disk) so it can log you
			in on each wiki you visit. Restarting the server logs you out.
		</p>
	{/if}
</div>

<style>
	.wrap {
		max-width: 560px;
		margin: 2rem auto;
	}
	.steps {
		padding-left: 1.3em;
		line-height: 1.7;
		font-size: 0.95rem;
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		margin: 1.5rem 0;
		padding: 1.25rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.88rem;
		font-weight: 500;
	}
	.small {
		font-size: 0.82rem;
	}
</style>
