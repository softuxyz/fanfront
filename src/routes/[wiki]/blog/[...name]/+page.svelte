<script lang="ts">
	import { formatDate, pageUrl, titleToPath } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const base = $derived(`/${data.wiki}/blog/${titleToPath(data.name)}`);
</script>

<svelte:head>
	<title>{data.name}'s blog · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">Blog posts by</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, `User:${data.name}`)}>{data.name}</a></h1>
	<nav class="links">
		<a href={pageUrl(data.wiki, `User:${data.name}`)}>User page</a>
		<a href="/{data.wiki}/wall/{titleToPath(data.name)}">Message wall</a>
		<a href="/{data.wiki}/contributions/{titleToPath(data.name)}">Contributions</a>
	</nav>

	{#if !data.enabled}
		<p class="notice">{data.site.name} doesn't have user blogs.</p>
	{:else if data.posts.length === 0}
		<p class="notice">{data.name} hasn't written any blog posts here.</p>
	{:else}
		<ul class="list">
			{#each data.posts as p (p.title)}
				<li>
					<a class="post" href={pageUrl(data.wiki, p.title)}>{p.label}</a>
					<div class="muted meta">
						<time datetime={p.timestamp}>{formatDate(p.timestamp)}</time>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
	<p class="pager">
		{#if data.paged}<a class="btn" href={base}>← Newest</a>{/if}
		{#if data.next}<a class="btn" href="{base}?continue={encodeURIComponent(data.next)}">Older posts →</a>{/if}
	</p>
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
	.links {
		display: flex;
		gap: 1rem;
		font-size: 0.9rem;
		margin: 0.25rem 0 1rem;
	}
	.post {
		font-weight: 600;
		font-size: 1.05rem;
	}
	.meta {
		font-size: 0.8rem;
	}
	.pager {
		display: flex;
		gap: 0.5rem;
	}
</style>
