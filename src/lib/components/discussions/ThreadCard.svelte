<script lang="ts">
	import Avatar from './Avatar.svelte';
	import Poll from './Poll.svelte';
	import { discussionsUserUrl, fullDate, imageUrl, threadUrl, timeAgo, type DThread } from './types.ts';

	let { thread: t, wiki, forumLink }: { thread: DThread; wiki: string; forumLink?: (id: string) => string } = $props();
	const href = $derived(threadUrl(wiki, t.id));
	const images = $derived(t.content.images.slice(0, 4));
</script>

<article class="card">
	<header>
		<a class="who" href={discussionsUserUrl(wiki, t.author.id)}>
			<Avatar user={t.author} size={28} />
			<span class="name">{t.author.name}</span>
		</a>
		<span class="muted">·</span>
		<time class="muted" datetime={new Date(t.created * 1000).toISOString()} title={fullDate(t.created)}
			>{timeAgo(t.created)}</time
		>
		{#if t.forumName}
			<span class="muted">in</span>
			<a class="cat" href={forumLink ? forumLink(t.forumId) : `/${wiki}/f?forum=${t.forumId}`}>{t.forumName}</a>
		{/if}
		{#if t.isLocked}<span class="badge" title="Locked">🔒 Locked</span>{/if}
	</header>

	<a class="main" {href}>
		<h2>{t.title || '(untitled)'}</h2>
		{#if t.excerpt}<p class="excerpt">{t.excerpt}</p>{/if}
	</a>

	{#if images.length}
		<a class="imgs n{images.length}" {href} aria-label="Open thread">
			{#each images as img, i (i)}
				<img src={imageUrl(img.url, 400)} alt="" loading="lazy" referrerpolicy="no-referrer" />
			{/each}
		</a>
	{:else if t.content.openGraphs[0]?.image}
		{@const og = t.content.openGraphs[0]}
		<a class="og muted" {href}>
			<img src={og.image} alt="" loading="lazy" referrerpolicy="no-referrer" />
			<span>{og.title?.replace(/ \| Fandom$/, '') ?? og.url}</span>
		</a>
	{/if}

	{#if t.poll}<Poll poll={t.poll} {wiki} />{/if}

	<footer class="muted">
		<span title="Upvotes">▲ {t.upvotes}</span>
		<a class="muted" {href}>💬 {t.replies} {t.replies === 1 ? 'reply' : 'replies'}</a>
		{#if t.tags.length}
			<span class="tags">
				{#each t.tags.slice(0, 4) as tag (tag.title)}
					<a class="tag" href="/{wiki}/wiki/{encodeURIComponent(tag.title.replace(/ /g, '_'))}">{tag.title}</a>
				{/each}
			</span>
		{/if}
	</footer>
</article>

<style>
	.card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.9em 1.1em;
	}
	header {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4em;
		font-size: 0.85rem;
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 0.45em;
		color: var(--text);
		font-weight: 600;
	}
	.cat {
		font-weight: 500;
	}
	.badge {
		font-size: 0.75rem;
		padding: 0 0.5em;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--border);
	}
	.main {
		display: block;
		color: inherit;
		text-decoration: none;
	}
	.main:hover h2 {
		color: var(--accent);
	}
	h2 {
		font-family: var(--serif);
		font-size: 1.3rem;
		line-height: 1.3;
		margin: 0.45em 0 0.25em;
	}
	.excerpt {
		margin: 0;
		color: var(--text);
		font-size: 0.93rem;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
		overflow-wrap: anywhere;
	}
	.imgs {
		display: grid;
		gap: 4px;
		margin-top: 0.7em;
		border-radius: 8px;
		overflow: hidden;
		max-height: 320px;
	}
	.imgs.n2,
	.imgs.n4 {
		grid-template-columns: 1fr 1fr;
	}
	.imgs.n3 {
		grid-template-columns: 2fr 1fr 1fr;
	}
	.imgs img {
		width: 100%;
		height: 100%;
		max-height: 320px;
		object-fit: cover;
		display: block;
	}
	.imgs.n1 img {
		width: auto;
		max-width: 100%;
		border-radius: 8px;
	}
	.imgs.n4 img {
		max-height: 158px;
	}
	.og {
		display: flex;
		align-items: center;
		gap: 0.7em;
		margin-top: 0.7em;
		border: 1px solid var(--border);
		border-radius: 8px;
		overflow: hidden;
		font-size: 0.85rem;
		background: var(--surface-2);
	}
	.og img {
		width: 72px;
		height: 72px;
		object-fit: cover;
	}
	footer {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 1.1em;
		margin-top: 0.7em;
		font-size: 0.85rem;
	}
	.tags {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.3em;
	}
	.tag {
		font-size: 0.75rem;
		padding: 0.05em 0.55em;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		color: var(--muted);
	}
</style>
