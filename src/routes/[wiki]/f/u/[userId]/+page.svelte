<script lang="ts">
	import Avatar from '#lib/components/discussions/Avatar.svelte';
	import PostBody from '#lib/components/discussions/PostBody.svelte';
	import { fullDate, threadUrl, timeAgo } from '#lib/components/discussions/types.ts';
	import { userUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const name = $derived(data.user?.name ?? `User ${data.userId}`);
</script>

<svelte:head>
	<title>{name} · Discussions · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<nav class="crumbs muted"><a href="/{data.wiki}/f">Discussions</a> › User</nav>
	<div class="head">
		{#if data.user}<Avatar user={data.user} size={56} />{/if}
		<div>
			<h1 class="page-title">{name}</h1>
			<p class="muted sub">
				{data.postCount.toLocaleString()} discussion posts on {data.site.name}
				{#if data.user}· <a href={userUrl(data.wiki, data.user.name)}>Profile</a>{/if}
			</p>
		</div>
	</div>

	{#if data.posts.length === 0}
		<p class="notice">No posts{data.page ? ' on this page' : ''}.</p>
	{/if}
	<ul class="list">
		{#each data.posts as p (p.id)}
			<li>
				<p class="meta muted">
					{p.isReply ? 'Replied to' : 'Posted'}
					<a href="{threadUrl(data.wiki, p.threadId)}#post-{p.id}">{p.threadTitle ?? p.content.raw.slice(0, 60) ?? 'a thread'}</a>
					{#if p.forumName}in {p.forumName}{/if}
					· <time title={fullDate(p.created)}>{timeAgo(p.created)}</time>
					· ▲ {p.upvotes}
				</p>
				{#if !p.isReply && p.threadTitle}<h2><a href={threadUrl(data.wiki, p.threadId)}>{p.threadTitle}</a></h2>{/if}
				<div class="body"><PostBody content={p.content} wiki={data.wiki} /></div>
			</li>
		{/each}
	</ul>

	<nav class="pager">
		{#if data.page > 0}<a class="btn" href="?page={data.page - 1}">← Newer</a>{:else}<span></span>{/if}
		{#if data.hasNext}<a class="btn" href="?page={data.page + 1}">Older →</a>{/if}
	</nav>
</div>

<style>
	.wrap {
		max-width: 820px;
		margin: 0 auto;
	}
	.crumbs {
		font-size: 0.88rem;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin: 0.4rem 0 1rem;
	}
	.sub {
		margin: 0;
	}
	.meta {
		font-size: 0.85rem;
		margin: 0 0 0.3em;
	}
	h2 {
		font-family: var(--serif);
		font-size: 1.15rem;
		margin: 0 0 0.3em;
	}
	.body {
		max-height: 18em;
		overflow: hidden;
		mask-image: linear-gradient(to bottom, black 75%, transparent);
	}
	.pager {
		display: flex;
		justify-content: space-between;
		margin: 1.5rem 0;
	}
</style>
