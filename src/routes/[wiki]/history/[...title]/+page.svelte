<script lang="ts">
	import ChangeRow from '#lib/components/ChangeRow.svelte';
	import { pageUrl, titleToPath } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>History: {data.title} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">Revision history of</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>
	{#if data.missing}
		<p class="notice">This page doesn't exist.</p>
	{:else}
		<ul class="list">
			{#each data.changes as c (c.revid)}
				<ChangeRow wiki={data.wiki} change={c} />
			{/each}
		</ul>
		{#if data.next}
			<p><a class="btn" href="/{data.wiki}/history/{titleToPath(data.title)}?continue={encodeURIComponent(data.next)}">Older edits →</a></p>
		{/if}
	{/if}
</div>

<style>
	.wrap {
		max-width: 920px;
		margin: 0 auto;
	}
	.crumb {
		margin: 0;
		font-size: 0.85rem;
	}
	h1 a {
		color: inherit;
	}
</style>
