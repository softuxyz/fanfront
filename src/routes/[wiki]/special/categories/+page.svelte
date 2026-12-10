<script lang="ts">
	import { page } from '$app/state';
	import { pageUrl } from '#lib/wiki.ts';
	import { withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const catNs = $derived(data.site.namespaces[14] || 'Category');
</script>

<svelte:head>
	<title>Categories · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">Categories</h1>

	<form class="sp-filters" method="get">
		<input class="input" name="from" value={data.from} placeholder="Start at…" aria-label="Start at" />
		<input class="input" name="prefix" value={data.prefix} placeholder="Starts with…" aria-label="Prefix" />
		<button class="btn">Go</button>
	</form>

	{#if data.categories.length}
		<ul class="sp-cols">
			{#each data.categories as c (c.name)}
				<li>
					<a href={pageUrl(data.wiki, `${catNs}:${c.name}`)}>{c.name}</a>
					<span class="muted sp-meta">({c.size.toLocaleString()})</span>
					{#if c.hidden}<span class="sp-tag">hidden</span>{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">No categories found.</p>
	{/if}
	<p class="sp-pager">
		{#if !data.first}<a class="btn" href={withParams(page.url, { continue: undefined })}>« First page</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { continue: data.next })}>Next page →</a>{/if}
	</p>
</div>
