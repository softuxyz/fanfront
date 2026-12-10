<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/comments/Avatar.svelte';
	import PostBody from '#lib/components/comments/PostBody.svelte';
	import WikiContent from '#lib/components/WikiContent.svelte';
	import { formatDate, pageUrl, titleToPath } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const wallUrl = $derived(`/${data.wiki}/wall/${titleToPath(data.owner.name)}`);
	let busy = $state(false);
	let composing = $state(false);

	const submitting = () => {
		busy = true;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = false;
		};
	};
</script>

<svelte:head>
	<title>
		{data.thread ? `${data.thread.title || 'Thread'} · ` : ''}Message wall: {data.owner.name} · {data.site.name}
	</title>
</svelte:head>

<div class="wrap">
	<div class="head">
		<div>
			<p class="crumb muted">
				{#if data.thread}<a href={wallUrl}>← Message wall</a>{:else}Message wall{/if}
			</p>
			<h1 class="page-title">{data.owner.name}</h1>
		</div>
		<div class="links">
			<a class="btn" href={pageUrl(data.wiki, `User:${data.owner.name}`)}>User page</a>
			{#if !data.disabled && !data.thread && data.user}
				<button class="btn primary" onclick={() => (composing = !composing)}>New message</button>
			{/if}
		</div>
	</div>

	{#if data.disabled}
		<div class="notice">
			{data.site.name} doesn't use message walls. Messages for {data.owner.name} go on their talk page.
		</div>
		<p>
			<a class="btn primary" href={pageUrl(data.wiki, data.talkPage)}>Open {data.talkPage}</a>
		</p>
	{:else if data.thread}
		{@const t = data.thread}
		<article class="thread">
			<h2 class="thread-title">{t.title || '(no title)'}</h2>
			{#if t.locked}<p class="notice">This thread is locked.</p>{/if}
			{@render post(t.first, false)}
			{#if t.replies.length}
				<ol class="replies">
					{#each t.replies as r, i (r.id)}
						<li id={i === t.replies.length - 1 ? 'latest' : undefined}>{@render post(r, true)}</li>
					{/each}
				</ol>
			{/if}
			{#if t.truncated}
				<p class="muted">This thread is very long; only some replies are shown.</p>
			{/if}

			{#if !t.locked}
				{#if data.user}
					<form class="reply-form" method="POST" action="?/reply" use:enhance={submitting}>
						<input type="hidden" name="ownerId" value={data.owner.id} />
						<input type="hidden" name="threadId" value={t.id} />
						<textarea
							class="input"
							name="text"
							rows="4"
							placeholder="Write a reply…"
							required
							value={form?.action === 'reply' ? form.text : ''}
						></textarea>
						{#if form?.error && form.action === 'reply'}<p class="notice error">{form.error}</p>{/if}
						<div class="row"><button class="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Reply'}</button></div>
					</form>
				{:else}
					<p class="muted"><a href="/{data.wiki}/login">Log in</a> to reply.</p>
				{/if}
			{/if}
		</article>
	{:else}
		{#if data.greeting && data.page === 0}
			<div class="greeting"><WikiContent html={data.greeting} /></div>
		{/if}

		{#if data.user && (composing || form?.action === 'thread')}
			<form class="new-thread" method="POST" action="?/thread" use:enhance={submitting}>
				<input type="hidden" name="ownerId" value={data.owner.id} />
				<input
					class="input"
					name="title"
					placeholder="Title"
					maxlength="200"
					required
					value={form?.action === 'thread' ? (form.title ?? '') : ''}
				/>
				<textarea
					class="input"
					name="text"
					rows="6"
					placeholder="Write a message to {data.owner.name}…"
					required
					value={form?.action === 'thread' ? form.text : ''}
				></textarea>
				{#if form?.error && form.action === 'thread'}<p class="notice error">{form.error}</p>{/if}
				<div class="row">
					<button type="button" class="btn" onclick={() => (composing = false)}>Cancel</button>
					<button class="btn primary" disabled={busy}>{busy ? 'Posting…' : 'Post message'}</button>
				</div>
			</form>
		{:else if !data.user}
			<p class="muted"><a href="/{data.wiki}/login">Log in</a> to leave {data.owner.name} a message.</p>
		{/if}

		{#if data.threads?.length}
			<ul class="list threads">
				{#each data.threads as t (t.id)}
					<li>
						<a class="t-title" href="?threadId={t.id}">{t.title || '(no title)'}</a>
						{#if t.locked}<span class="badge">locked</span>{/if}
						<p class="excerpt">{t.excerpt}{t.excerpt.length >= 240 ? '…' : ''}</p>
						<div class="t-meta muted">
							<Avatar name={t.author.name} src={t.author.avatar} size={20} />
							<a href={pageUrl(data.wiki, `User:${t.author.name}`)}>{t.author.name}</a>
							<span>· {formatDate(t.created)}</span>
							<span>· {t.replies} {t.replies === 1 ? 'reply' : 'replies'}</span>
							{#if t.modified && t.replies}<span>· last activity {formatDate(t.modified)}</span>{/if}
						</div>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted empty">{data.page ? 'No more messages.' : `${data.owner.name}'s wall is empty.`}</p>
		{/if}

		<nav class="pager">
			{#if data.page}
				<a class="btn" href="?page={data.page - 1}{data.pivot ? `&pivot=${data.pivot}` : ''}">← Newer</a>
			{/if}
			{#if data.hasMore}
				<a class="btn" href="?page={data.page + 1}{data.pivot ? `&pivot=${data.pivot}` : ''}">Older →</a>
			{/if}
		</nav>
	{/if}
</div>

{#snippet post(p: { id: string; author: { name: string; avatar?: string }; created: string; edited: boolean; html: string }, reply: boolean)}
	<div class="post" class:reply>
		<Avatar name={p.author.name} src={p.author.avatar} size={reply ? 30 : 40} />
		<div class="main">
			<div class="meta">
				<a class="author" href={pageUrl(data.wiki, `User:${p.author.name}`)}>{p.author.name}</a>
				<time class="muted" datetime={p.created}>{formatDate(p.created)}</time>
				{#if p.edited}<span class="muted">· edited</span>{/if}
			</div>
			<PostBody html={p.html} />
		</div>
	</div>
{/snippet}

<style>
	.wrap {
		max-width: 820px;
		margin: 0 auto;
	}
	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
		padding-bottom: 0.6rem;
		border-bottom: 1px solid var(--border);
	}
	.crumb {
		margin: 0;
		font-size: 0.9rem;
	}
	.links {
		display: flex;
		gap: 0.5em;
	}
	.greeting {
		margin-bottom: 1.2rem;
		padding: 0.8rem 1rem;
		border-radius: var(--radius);
		background: var(--surface);
		border: 1px solid var(--border);
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 0.6em;
		margin: 0 0 1.5rem;
	}
	textarea {
		resize: vertical;
	}
	.row {
		display: flex;
		justify-content: flex-end;
		gap: 0.5em;
	}
	form .notice {
		margin: 0;
	}
	.threads li {
		padding: 0.9em 0;
	}
	.t-title {
		font-weight: 600;
		font-size: 1.05rem;
	}
	.badge {
		margin-left: 0.5em;
		font-size: 0.75rem;
		padding: 0.05em 0.5em;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		color: var(--muted);
	}
	.excerpt {
		margin: 0.25em 0 0.4em;
		overflow-wrap: anywhere;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.t-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35em;
		font-size: 0.85rem;
	}
	.pager {
		display: flex;
		justify-content: space-between;
		margin-top: 1.2rem;
	}
	.pager :global(.btn:only-child) {
		margin-left: auto;
	}
	.thread-title {
		font-family: var(--serif);
		font-weight: 600;
		font-size: 1.5rem;
		margin: 0.2em 0 0.8em;
	}
	.post {
		display: flex;
		gap: 0.8em;
		align-items: flex-start;
	}
	.main {
		flex: 1;
		min-width: 0;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25em 0.6em;
		align-items: baseline;
		font-size: 0.88rem;
		margin-bottom: 0.25em;
	}
	.author {
		font-weight: 600;
		color: var(--text);
	}
	.replies {
		list-style: none;
		margin: 1.2rem 0 1.5rem calc(40px + 0.8em);
		padding: 0 0 0 1rem;
		border-left: 2px solid var(--border);
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}
	.reply-form {
		margin-top: 1.2rem;
	}
	.empty {
		margin-top: 1.5rem;
	}
	@media (max-width: 600px) {
		.replies {
			margin-left: 0.5rem;
		}
	}
</style>
