<script lang="ts">
	import { page } from '$app/state';
	import { formatDate, pageUrl } from '#lib/wiki.ts';
	import { withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// What the "value" column means for each report.
	const valueLabel = $derived.by(() => {
		const n = data.name;
		if (n.startsWith('Wanted') || n.startsWith('Mostlinked')) return 'links';
		if (n === 'Shortpages' || n === 'Longpages') return 'bytes';
		if (n === 'Fewestrevisions') return 'revisions';
		if (n === 'Mostcategories') return 'categories';
		return '';
	});
</script>

<svelte:head>
	<title>{data.label} · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">{data.label}</h1>
	{#if data.cached !== undefined}
		<p class="muted sp-meta">This report is cached by Fandom{data.cached ? `; last updated ${formatDate(data.cached)}` : ''}.</p>
	{/if}

	{#if data.results.length}
		<ol class="sp-cols" start={data.offset + 1}>
			{#each data.results as r, i (r.title + i)}
				<li>
					<a href={pageUrl(data.wiki, r.title)}>{r.title}</a>
					{#if valueLabel}<span class="muted sp-meta">({Number(r.value).toLocaleString()} {valueLabel})</span>{/if}
				</li>
			{/each}
		</ol>
	{:else}
		<p class="muted">Nothing in this report.</p>
	{/if}
	<p class="sp-pager">
		{#if data.offset}<a class="btn" href={withParams(page.url, { offset: undefined })}>« First page</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { offset: data.next })}>Next 100 →</a>{/if}
	</p>
</div>
