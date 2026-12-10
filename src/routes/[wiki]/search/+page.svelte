<script lang="ts">
	import { editUrl, formatDate, pageUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Search: {data.q} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<h1 class="page-title">Search</h1>
	<form method="get" class="form">
		<input class="input" name="q" value={data.q} placeholder="Search {data.site.name}" />
		<button class="btn primary">Search</button>
	</form>

	{#if data.q}
		{#if data.exact}
			<p class="notice">
				There is a page called <a href={pageUrl(data.wiki, data.exact)}><strong>{data.exact}</strong></a>.
			</p>
		{:else}
			<p class="notice">
				No page is titled “{data.q}”. <a href={editUrl(data.wiki, data.q)}>Create it</a>
			</p>
		{/if}

		<p class="muted count">{data.total.toLocaleString()} results</p>
		<ul class="list">
			{#each data.results as r (r.title)}
				<li>
					<a class="title" href={pageUrl(data.wiki, r.title)}>{r.title}</a>
					<p class="snippet">{@html r.snippet}</p>
					<span class="muted meta">{r.words.toLocaleString()} words · {formatDate(r.timestamp)}</span>
				</li>
			{/each}
		</ul>

		<div class="pager">
			{#if data.offset > 0}
				<a class="btn" href="?q={encodeURIComponent(data.q)}&offset={Math.max(0, data.offset - 20)}">← Previous</a>
			{/if}
			{#if data.next}
				<a class="btn" href="?q={encodeURIComponent(data.q)}&offset={data.next}">Next →</a>
			{/if}
		</div>
	{/if}
</div>

<style>
	.wrap {
		max-width: 820px;
		margin: 0 auto;
	}
	.form {
		display: flex;
		gap: 0.5rem;
		margin: 1rem 0;
	}
	.count {
		font-size: 0.85rem;
	}
	.title {
		font-size: 1.12rem;
		font-weight: 600;
	}
	.snippet {
		margin: 0.25rem 0;
		font-size: 0.93rem;
	}
	.meta {
		font-size: 0.8rem;
	}
	.pager {
		display: flex;
		gap: 0.5rem;
		margin-top: 1.5rem;
	}
</style>
