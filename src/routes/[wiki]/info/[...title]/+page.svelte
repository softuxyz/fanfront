<script lang="ts">
	import { formatDate, historyUrl, pageUrl, titleToPath, userUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const path = $derived(titleToPath(data.title));
	const nsName = $derived(data.site.namespaces[data.ns] || '(Main)');
	const visibleCats = $derived(data.categories.filter((c) => !c.hidden));
	const hiddenCats = $derived(data.categories.filter((c) => c.hidden));
	const expiry = (e: string) => (e === 'infinity' ? 'indefinitely' : `until ${formatDate(e)}`);
</script>

<svelte:head>
	<title>Information: {data.title} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">Page information</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>
	{#if data.redirectedFrom}<p class="muted">Redirected from {data.redirectedFrom}</p>{/if}

	{#if data.missing}
		<p class="notice">This page doesn't exist.</p>
	{:else}
		<section>
			<h2>Basic information</h2>
			<dl>
				<dt>Display title</dt><dd>{data.displaytitle?.replace(/<[^>]*>/g, '') ?? data.title}</dd>
				<dt>Namespace</dt><dd>{nsName} ({data.ns})</dd>
				<dt>Page ID</dt><dd>{data.pageid}</dd>
				<dt>Length</dt><dd>{data.length?.toLocaleString()} bytes</dd>
				<dt>Content model</dt><dd>{data.contentmodel}</dd>
				<dt>Language</dt><dd>{data.pagelanguage}</dd>
				{#if data.isRedirect}<dt>Redirect</dt><dd>This page is a redirect.</dd>{/if}
				<dt>Watchers</dt>
				<dd>
					{#if data.watchers !== undefined}
						{data.watchers}{#if data.visitingwatchers !== undefined} ({data.visitingwatchers} visited recent edits){/if}
					{:else}
						<span class="muted">Fewer than 30 or hidden</span>
					{/if}
				</dd>
				<dt>Redirects to this page</dt>
				<dd>
					<a href="/{data.wiki}/links/{path}?show=redirects">{data.redirects.length}{data.redirects.length >= 500 ? '+' : ''}</a>
				</dd>
				<dt>Talk page</dt><dd>{data.talkid ? 'Exists' : 'None'}</dd>
				<dt>Last re-rendered</dt><dd>{data.touched ? formatDate(data.touched) : ''}</dd>
			</dl>
		</section>

		<section>
			<h2>Protection</h2>
			{#if data.protection.length}
				<dl>
					{#each data.protection as p, i (i)}
						<dt>{p.type[0].toUpperCase() + p.type.slice(1)}</dt>
						<dd>
							{p.level} {expiry(p.expiry)}
							{#if p.source}<span class="muted">(cascading from {p.source})</span>{/if}
						</dd>
					{/each}
				</dl>
			{:else}
				<p class="muted">Not protected: anyone can edit and move it.</p>
			{/if}
			{#if data.user}<p><a href="/{data.wiki}/protect/{path}">Change protection</a></p>{/if}
		</section>

		<section>
			<h2>Edit history</h2>
			<dl>
				{#if data.first}
					<dt>Created by</dt>
					<dd><a href={userUrl(data.wiki, data.first.user)}>{data.first.user}</a></dd>
					<dt>Created</dt>
					<dd><a href="/{data.wiki}/diff?to={data.first.revid}">{formatDate(data.first.timestamp)}</a></dd>
				{/if}
				{#if data.latest}
					<dt>Latest editor</dt>
					<dd><a href={userUrl(data.wiki, data.latest.user)}>{data.latest.user}</a></dd>
					<dt>Latest edit</dt>
					<dd>
						<a href="/{data.wiki}/diff?to={data.latest.revid}">{formatDate(data.latest.timestamp)}</a>
						{#if data.latest.comment}<span class="muted">· {data.latest.comment}</span>{/if}
					</dd>
				{/if}
			</dl>
			<p><a href={historyUrl(data.wiki, data.title)}>Full history</a></p>
		</section>

		<section>
			<h2>Categories ({visibleCats.length})</h2>
			{#if visibleCats.length}
				<p class="chips">
					{#each visibleCats as c (c.title)}<a class="chip" href={pageUrl(data.wiki, c.title)}>{c.title.replace(/^[^:]+:/, '')}</a>{/each}
				</p>
			{:else}<p class="muted">None.</p>{/if}
			{#if hiddenCats.length}
				<p class="muted small">Hidden categories:</p>
				<p class="chips">
					{#each hiddenCats as c (c.title)}<a class="chip" href={pageUrl(data.wiki, c.title)}>{c.title.replace(/^[^:]+:/, '')}</a>{/each}
				</p>
			{/if}
		</section>

		<section>
			<h2>Templates used ({data.templates.length}{data.moreTemplates ? '+' : ''})</h2>
			{#if data.templates.length}
				<ul class="cols">
					{#each data.templates as t (t)}<li><a href={pageUrl(data.wiki, t)}>{t}</a></li>{/each}
				</ul>
			{:else}<p class="muted">None.</p>{/if}
		</section>

		{#if Object.keys(data.pageprops).length}
			<section>
				<h2>Page properties</h2>
				<dl>
					{#each Object.entries(data.pageprops) as [k, v] (k)}
						<dt><code>{k}</code></dt><dd class="prop">{v}</dd>
					{/each}
				</dl>
			</section>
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
	h2 {
		font-size: 1.15rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.3rem;
		margin-top: 1.8rem;
	}
	dl {
		display: grid;
		grid-template-columns: minmax(140px, 220px) 1fr;
		gap: 0.4rem 1rem;
		margin: 0;
		font-size: 0.93rem;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.prop {
		font-size: 0.85rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.chip {
		padding: 0.15em 0.6em;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--text);
		font-size: 0.85rem;
	}
	.cols {
		columns: 2 260px;
		padding-left: 1.2em;
		font-size: 0.9rem;
	}
	.small {
		font-size: 0.85rem;
		margin-bottom: 0.2rem;
	}
</style>
