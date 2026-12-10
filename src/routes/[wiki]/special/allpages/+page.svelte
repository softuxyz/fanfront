<script lang="ts">
	import { page } from '$app/state';
	import { pageUrl } from '#lib/wiki.ts';
	import { namespaceOptions, withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const isPrefix = $derived(data.prefix !== null);
</script>

<svelte:head>
	<title>{isPrefix ? 'Pages by prefix' : 'All pages'} · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">{isPrefix ? 'Pages by prefix' : 'All pages'}</h1>

	<form class="sp-filters" method="get">
		<select class="input" name="namespace" value={String(data.namespace)} aria-label="Namespace">
			{#each namespaceOptions(data.site.namespaces) as [id, name] (id)}<option value={String(id)}>{name}</option>{/each}
		</select>
		{#if isPrefix}
			<input class="input" name="prefix" value={data.prefix} placeholder="Title starts with…" aria-label="Prefix" />
		{:else}
			<input class="input" name="from" value={data.from} placeholder="Start at…" aria-label="Start at" />
		{/if}
		<select class="input" name="redirects" value={data.redirects} aria-label="Redirects">
			<option value="all">Include redirects</option>
			<option value="nonredirects">Hide redirects</option>
			<option value="redirects">Only redirects</option>
		</select>
		<button class="btn">Go</button>
		<a class="muted" href={isPrefix ? `/${data.wiki}/special/allpages` : `/${data.wiki}/special/allpages?prefix=`}>
			{isPrefix ? 'Browse alphabetically instead' : 'Search by prefix instead'}
		</a>
	</form>

	{#if data.pages.length}
		<ul class="sp-cols">
			{#each data.pages as t (t)}<li><a href={pageUrl(data.wiki, t)}>{t}</a></li>{/each}
		</ul>
	{:else}
		<p class="muted">No pages found.</p>
	{/if}
	<p class="sp-pager">
		{#if !data.first}<a class="btn" href={withParams(page.url, { continue: undefined })}>« First page</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { continue: data.next })}>Next page →</a>{/if}
	</p>
</div>
