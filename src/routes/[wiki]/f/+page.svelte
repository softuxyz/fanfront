<script lang="ts">
	import { goto } from '$app/navigation';
	import ThreadCard from '#lib/components/discussions/ThreadCard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function feedUrl(o: { sort?: string; forum?: string; pivot?: string; page?: number }) {
		const q = new URLSearchParams();
		const sort = o.sort ?? data.sort;
		const forum = 'forum' in o ? o.forum : data.forumId;
		if (sort === 'trending') q.set('sort', 'trending');
		if (forum) q.set('forum', forum);
		if (o.pivot) {
			q.set('pivot', o.pivot);
			if (o.page) q.set('page', String(o.page));
		}
		const s = q.toString();
		return `/${data.wiki}/f${s ? '?' + s : ''}`;
	}

	const forumLink = (id: string) => feedUrl({ forum: id });
	const current = $derived(data.forums.find((f) => f.id === data.forumId));
	const newer = $derived(
		data.page > 1 ? feedUrl({ pivot: data.pivot, page: data.page - 1 }) : data.pivot ? feedUrl({}) : undefined
	);
	const older = $derived(data.next?.pivot ? feedUrl({ pivot: data.next.pivot, page: data.next.page }) : undefined);
</script>

<svelte:head>
	<title>{current ? `${current.name} · ` : ''}Discussions · {data.site.name}</title>
</svelte:head>

<div class="layout">
	<div class="feed">
		<div class="head">
			<div>
				<h1 class="page-title">{current?.name ?? 'Discussions'}</h1>
				<p class="muted sub">
					{#if current}
						{current.threadCount.toLocaleString()} threads{#if current.description} · {current.description}{/if}
					{:else}
						{data.threadCount.toLocaleString()} threads on {data.site.name}
					{/if}
				</p>
			</div>
			<a class="btn primary" href="/{data.wiki}/f/new{data.forumId ? `?forum=${data.forumId}` : ''}">+ New post</a>
		</div>

		{#if data.readOnly}
			<p class="notice">Discussions on this wiki are read-only right now.</p>
		{/if}

		<div class="toolbar">
			<nav class="tabs" aria-label="Sort">
				<a href={feedUrl({ sort: 'latest' })} class:active={data.sort === 'latest'}>Latest</a>
				<a href={feedUrl({ sort: 'trending' })} class:active={data.sort === 'trending'}>Trending</a>
			</nav>
			<label class="cat-select">
				<span class="muted">Category</span>
				<select
					class="input"
					value={data.forumId ?? ''}
					onchange={(e) => goto(feedUrl({ forum: e.currentTarget.value || undefined }))}
				>
					<option value="">All</option>
					{#each data.forums as f (f.id)}
						<option value={f.id}>{f.name}</option>
					{/each}
				</select>
			</label>
		</div>

		{#if data.threads.length === 0}
			<p class="notice">No threads here yet.</p>
		{:else}
			<div class="threads">
				{#each data.threads as t (t.id)}
					<ThreadCard thread={t} wiki={data.wiki} {forumLink} />
				{/each}
			</div>
		{/if}

		<nav class="pager" aria-label="Pages">
			{#if newer}<a class="btn" href={newer}>← Newer</a>{:else}<span></span>{/if}
			{#if data.page > 0}<span class="muted">Page {data.page + 1}</span>{/if}
			{#if older}<a class="btn" href={older}>Older →</a>{/if}
		</nav>
	</div>

	<aside class="side">
		<h2>Categories</h2>
		<ul>
			<li><a href={feedUrl({ forum: undefined })} class:active={!data.forumId}>All</a></li>
			{#each data.forums as f (f.id)}
				<li>
					<a href={forumLink(f.id)} class:active={f.id === data.forumId}>
						<span>{f.name}</span>
						<span class="muted n">{f.threadCount.toLocaleString()}</span>
					</a>
				</li>
			{/each}
		</ul>
	</aside>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 240px;
		gap: 2rem;
		max-width: 1080px;
		margin: 0 auto;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}
	.sub {
		margin: 0 0 0.8rem;
		font-size: 0.9rem;
	}
	.toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--border);
	}
	.tabs {
		display: flex;
		gap: 0.2rem;
	}
	.tabs a {
		padding: 0.5em 0.9em;
		color: var(--muted);
		font-weight: 500;
		border-bottom: 2px solid transparent;
		margin-bottom: -1px;
	}
	.tabs a:hover {
		color: var(--text);
		text-decoration: none;
	}
	.tabs a.active {
		color: var(--text);
		border-bottom-color: var(--accent);
	}
	.cat-select {
		display: none;
		align-items: center;
		gap: 0.5em;
		font-size: 0.85rem;
		padding-bottom: 0.4em;
	}
	.cat-select select {
		width: auto;
		padding: 0.3em 0.6em;
	}
	.threads {
		display: grid;
		gap: 0.9rem;
	}
	.pager {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin: 1.5rem 0;
	}
	.side h2 {
		font-size: 0.8rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
		margin: 0.6rem 0 0.5rem;
	}
	.side ul {
		list-style: none;
		padding: 0;
		margin: 0;
		position: sticky;
		top: 1rem;
	}
	.side a {
		display: flex;
		justify-content: space-between;
		gap: 0.5em;
		padding: 0.35em 0.6em;
		border-radius: 6px;
		color: var(--text);
		font-size: 0.9rem;
	}
	.side a:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	.side a.active {
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 600;
	}
	.n {
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 820px) {
		.layout {
			grid-template-columns: 1fr;
		}
		.side {
			display: none;
		}
		.cat-select {
			display: flex;
		}
	}
</style>
