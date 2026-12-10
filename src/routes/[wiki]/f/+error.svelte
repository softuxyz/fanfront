<script lang="ts">
	import { page } from '$app/state';

	const wiki = $derived(page.params.wiki);
	const disabled = $derived(page.status === 404 && /not enabled/i.test(page.error?.message ?? ''));
</script>

<svelte:head>
	<title>{disabled ? 'Discussions not enabled' : `Discussions · ${page.status}`}</title>
</svelte:head>

<div class="wrap">
	{#if disabled}
		<p class="icon" aria-hidden="true">💬</p>
		<h1 class="page-title">Discussions aren't enabled here</h1>
		<p class="muted">
			This wiki doesn't use Fandom Discussions. Its community may talk on article comments, message walls or
			talk pages instead.
		</p>
	{:else if page.status === 401 || page.status === 403}
		<h1 class="page-title">You need to log in</h1>
		<p class="muted">{page.error?.message}</p>
		<p><a class="btn primary" href="/{wiki}/login">Log in</a></p>
	{:else}
		<h1 class="page-title">{page.status === 404 ? 'Not found' : 'Something went wrong'}</h1>
		<p class="muted">{page.error?.message}</p>
	{/if}
	<p class="actions">
		<a class="btn" href="/{wiki}">← Back to the wiki</a>
		{#if !disabled}<a class="btn" href="/{wiki}/f">All discussions</a>{/if}
	</p>
</div>

<style>
	.wrap {
		max-width: 560px;
		margin: 10vh auto;
		text-align: center;
	}
	.icon {
		font-size: 2.5rem;
		margin: 0;
	}
	.actions {
		display: flex;
		gap: 0.5rem;
		justify-content: center;
	}
</style>
