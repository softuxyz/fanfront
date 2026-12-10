<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} · FanFront</title>
</svelte:head>

<main>
	<p class="code">{page.status}</p>
	<h1>{page.status === 404 ? 'Not found' : 'Something went wrong'}</h1>
	<p class="muted">{page.error?.message}</p>
	<p><a class="btn" href="/">← Back to all wikis</a> <button class="btn" onclick={() => location.reload()}>Retry</button></p>
</main>

<style>
	main {
		max-width: 560px;
		margin: 15vh auto;
		padding: 0 1.5rem;
	}
	.code {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--accent);
		margin: 0;
	}
	h1 {
		font-family: var(--serif);
		margin: 0.2rem 0 0.5rem;
	}
	p:last-child {
		display: flex;
		gap: 0.5rem;
	}
</style>
