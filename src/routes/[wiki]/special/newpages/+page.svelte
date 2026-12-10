<script lang="ts">
	import { page } from '$app/state';
	import ChangeRow from '#lib/components/ChangeRow.svelte';
	import { namespaceOptions, withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>New pages · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">New pages</h1>

	<form class="sp-filters" method="get">
		<select class="input" name="namespace" value={data.namespace} aria-label="Namespace">
			<option value="all">All namespaces</option>
			{#each namespaceOptions(data.site.namespaces) as [id, name] (id)}<option value={String(id)}>{name}</option>{/each}
		</select>
		<label><input type="checkbox" name="redirects" checked={data.showRedirects} /> Show redirects</label>
		<label><input type="checkbox" name="bots" checked={data.showBots} /> Show bots</label>
		<button class="btn">Go</button>
	</form>

	{#if data.changes.length}
		<ul class="list">
			{#each data.changes as c (c.revid)}<ChangeRow wiki={data.wiki} change={c} showTitle />{/each}
		</ul>
	{:else}
		<p class="muted">No new pages in the recent changes window.</p>
	{/if}
	<p class="sp-pager">
		{#if !data.first}<a class="btn" href={withParams(page.url, { continue: undefined })}>« Newest</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { continue: data.next })}>Older →</a>{/if}
	</p>
</div>
