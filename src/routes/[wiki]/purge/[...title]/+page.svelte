<script lang="ts">
	import { enhance } from '$app/forms';
	import { pageUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>Purge {data.title} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">Purge</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>
	<p>Purging makes Fandom re-render the page, which picks up changes to templates and images it uses.</p>
	{#if form?.error}<p class="notice error">{form.error}</p>{/if}
	<form
		method="post"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				await update();
				busy = false;
			};
		}}
	>
		<button class="btn primary" disabled={busy}>{busy ? 'Purging…' : 'Purge page'}</button>
		<a class="btn" href={pageUrl(data.wiki, data.title)}>Cancel</a>
	</form>
</div>

<style>
	.wrap {
		max-width: 720px;
		margin: 0 auto;
	}
	.crumb {
		margin: 0;
		font-size: 0.85rem;
	}
	h1 a {
		color: inherit;
	}
	form {
		display: flex;
		gap: 0.5rem;
	}
</style>
