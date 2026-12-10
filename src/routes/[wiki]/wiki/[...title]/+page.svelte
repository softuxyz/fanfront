<script lang="ts">
	import WikiContent from '#lib/components/WikiContent.svelte';
	import ArticleComments from '#lib/components/ArticleComments.svelte';
	import WatchButton from '#lib/components/WatchButton.svelte';
	import UserBanner from '#lib/components/UserBanner.svelte';
	import PageToolsMenu from '#lib/components/PageToolsMenu.svelte';
	import FileInfo from '#lib/components/FileInfo.svelte';
	import { editUrl, historyUrl, pageUrl, titleToPath, wikiOrigin } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const info = $derived(data.info);
	const isTalk = $derived(info.ns >= 0 && info.ns % 2 === 1);
	// User / User talk pages (and their subpages) get the user banner.
	const userName = $derived(
		info.ns === 2 || info.ns === 3 ? info.text.split('/')[0] : undefined
	);
</script>

<svelte:head>
	<title>{data.missing ? data.title : data.displaytitle} · {data.site.name}</title>
</svelte:head>

{#snippet tabs()}
	<!-- User pages get their tabs from the UserBanner instead. -->
	{#if info.talk && !userName}
		<nav class="ns-tabs">
			<a href={pageUrl(data.wiki, info.subject)} class:on={!isTalk}>{info.ns === 2 || info.ns === 3 ? 'User page' : info.ns === 0 || info.ns === 1 ? 'Article' : 'Page'}</a>
			<a href={pageUrl(data.wiki, info.talk)} class:on={isTalk}>Talk</a>
		</nav>
	{/if}
{/snippet}

{#if userName}
	<UserBanner wiki={data.wiki} username={userName} user={data.user} />
{/if}

{#if data.special}
	<article class="missing">
		<h1 class="page-title">{data.title}</h1>
		<p class="muted">FanFront doesn't have its own version of this special page yet.</p>
		<p>
			<a class="btn" href="{wikiOrigin(data.wiki)}/wiki/{titleToPath(data.title)}" target="_blank" rel="noopener noreferrer">Open it on Fandom ↗</a>
		</p>
	</article>
{:else if data.missing}
	<article class="missing">
		{@render tabs()}
		<h1 class="page-title">{data.title}</h1>
		<p class="muted">This page doesn't exist on {data.site.name} yet.</p>
		<p>
			<a class="btn primary" href={editUrl(data.wiki, data.title)}>{isTalk ? 'Start a discussion' : 'Create this page'}</a>
			<a class="btn" href="/{data.wiki}/search?q={encodeURIComponent(data.title)}">Search for it</a>
		</p>
	</article>
{:else}
	<div class="layout">
		<aside class="toc-col">
			{#if data.toc.length > 1}
				<nav class="toc">
					<div class="toc-title">Contents</div>
					<ul>
						{#each data.toc as s (s.anchor)}
							<li style="--lvl:{s.level - 1}">
								<a href="#{s.anchor}"><span class="num">{s.number}</span>{s.text}</a>
							</li>
						{/each}
					</ul>
				</nav>
			{/if}
		</aside>

		<article>
			{@render tabs()}
			<div class="head">
				<h1 class="page-title">{data.displaytitle}</h1>
				<div class="actions">
					<WatchButton wiki={data.wiki} title={data.title} user={data.user} />
					{#if isTalk}
						<a class="btn primary" href={editUrl(data.wiki, data.title, 'new')}>Add topic</a>
					{/if}
					<a class="btn" href={editUrl(data.wiki, data.title)}>Edit</a>
					<a class="btn" href={historyUrl(data.wiki, data.title)}>History</a>
					<PageToolsMenu wiki={data.wiki} title={data.title} ns={info.ns} user={data.user} />
				</div>
			</div>
			{#if data.redirectedFrom}
				<p class="redirect muted">Redirected from <em>{data.redirectedFrom}</em></p>
			{/if}

			{#if info.ns === 6}
				<FileInfo wiki={data.wiki} title={data.title} user={data.user} />
			{/if}

			<WikiContent html={data.html} />

			{#if data.members.length}
				<section class="members">
					<h2>Pages in this category ({data.members.length})</h2>
					<ul>
						{#each data.members as m (m.title)}
							<li><a href={pageUrl(data.wiki, m.title)}>{m.title}</a></li>
						{/each}
					</ul>
				</section>
			{/if}

			{#if data.categories.length}
				<footer class="cats">
					<span class="muted">Categories:</span>
					{#each data.categories as c (c)}
						<a class="cat" href={pageUrl(data.wiki, `${data.site.namespaces[14]}:${c}`)}>{c}</a>
					{/each}
				</footer>
			{/if}

			{#if info.ns === 0 && data.title !== data.site.mainpage}
				<ArticleComments wiki={data.wiki} title={data.title} pageid={data.pageid} user={data.user} />
			{/if}
		</article>
	</div>
{/if}

<style>
	.layout {
		display: grid;
		grid-template-columns: 230px minmax(0, 1fr);
		gap: 2.5rem;
	}
	article {
		min-width: 0;
		max-width: 1000px;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 0.6rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--border);
	}
	.actions {
		display: flex;
		gap: 0.4rem;
		padding-top: 0.4rem;
	}
	.ns-tabs {
		display: flex;
		gap: 0.25rem;
		margin-bottom: 0.4rem;
		font-size: 0.85rem;
	}
	.ns-tabs a {
		padding: 0.25em 0.75em;
		border-radius: 999px;
		color: var(--muted);
	}
	.ns-tabs a.on {
		background: var(--surface-2);
		color: var(--text);
		font-weight: 600;
	}
	.ns-tabs a:hover {
		text-decoration: none;
		color: var(--text);
	}
	.redirect {
		margin: -0.6rem 0 1rem;
		font-size: 0.88rem;
	}
	.toc {
		position: sticky;
		top: 80px;
		max-height: calc(100vh - 100px);
		overflow-y: auto;
		font-size: 0.85rem;
		padding-right: 0.5rem;
	}
	.toc-title {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		margin-bottom: 0.5rem;
		font-weight: 600;
	}
	.toc ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.toc li {
		padding-left: calc(var(--lvl) * 0.9rem);
	}
	.toc a {
		display: block;
		padding: 0.22em 0.5em;
		border-radius: 6px;
		color: var(--muted);
		line-height: 1.35;
	}
	.toc a:hover {
		background: var(--surface-2);
		color: var(--text);
		text-decoration: none;
	}
	.num {
		opacity: 0.6;
		margin-right: 0.5em;
		font-variant-numeric: tabular-nums;
	}
	.members h2 {
		font-size: 1.2rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.3rem;
	}
	.members ul {
		columns: 3 220px;
		padding-left: 1.2em;
		font-size: 0.95rem;
	}
	.cats {
		margin-top: 3rem;
		padding-top: 1rem;
		border-top: 1px solid var(--border);
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		font-size: 0.85rem;
	}
	.cat {
		padding: 0.2em 0.65em;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--text);
	}
	.missing {
		max-width: 720px;
		margin: 4rem auto;
	}
	.missing p {
		display: flex;
		gap: 0.5rem;
	}
	@media (max-width: 1000px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.toc-col {
			display: none;
		}
	}
</style>
