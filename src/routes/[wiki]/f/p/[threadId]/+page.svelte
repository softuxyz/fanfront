<script lang="ts">
	import { enhance } from '$app/forms';
	import Post from '#lib/components/discussions/Post.svelte';
	import Poll from '#lib/components/discussions/Poll.svelte';
	import type { DPost } from '#lib/components/discussions/types.ts';
	import { pageUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const t = $derived(data.thread);

	// Older replies fetched in place ("Show older replies").
	let earlier: DPost[] = $state([]);
	// svelte-ignore state_referenced_locally
	let olderPivot: string | undefined = $state(data.older);
	let loadingOlder = $state(false);
	let olderError = $state('');
	let lastThread = '';

	$effect(() => {
		// Reset when navigating to another thread / page of replies.
		const key = `${data.thread.id}:${data.pivot ?? ''}`;
		if (key !== lastThread) {
			lastThread = key;
			earlier = [];
			olderPivot = data.older;
		}
	});

	const replies = $derived.by(() => {
		const seen = new Set(data.replies.map((r) => r.id));
		return [...earlier.filter((r) => !seen.has(r.id)), ...data.replies];
	});

	async function showOlder(e: MouseEvent) {
		if (!olderPivot) return;
		e.preventDefault();
		loadingOlder = true;
		olderError = '';
		try {
			const res = await fetch(`/${data.wiki}/f/api?thread=${t.id}&pivot=${olderPivot}`);
			const out = await res.json();
			if (!res.ok || out.error) throw new Error(out.error ?? `HTTP ${res.status}`);
			earlier = [...out.replies, ...earlier];
			olderPivot = out.older;
		} catch (err) {
			olderError = (err as Error).message;
		} finally {
			loadingOlder = false;
		}
	}

	// svelte-ignore state_referenced_locally
	let replyText = $state(form && 'replyText' in form ? String(form.replyText ?? '') : '');
	let sending = $state(false);
	let replyError = $state('');
	const actionError = $derived(form && 'error' in form && !('replyText' in form) ? String(form.error) : '');
</script>

<svelte:head>
	<title>{t.title || 'Discussion'} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<nav class="crumbs muted">
		<a href="/{data.wiki}/f">Discussions</a>
		{#if t.forumName}› <a href="/{data.wiki}/f?forum={t.forumId}">{t.forumName}</a>{/if}
	</nav>

	<h1 class="page-title">{t.title || '(untitled)'}</h1>
	{#if t.isLocked}<p class="notice">🔒 This thread is locked; no new replies can be added.</p>{/if}

	{#if actionError}<p class="notice error">{actionError}</p>{/if}

	<Post
		post={data.firstPost}
		wiki={data.wiki}
		user={data.user}
		siteId={data.siteId}
		threadTitle={t.title}
		locked={t.isLocked}
	>
		{#snippet extra()}
			{#if t.poll}<Poll poll={t.poll} wiki={data.wiki} user={data.user} interactive={!t.isLocked} />{/if}
			{#if t.tags.length}
				<p class="tags">
					{#each t.tags as tag (tag.title)}
						<a class="tag" href={pageUrl(data.wiki, tag.title)}>{tag.title}</a>
					{/each}
				</p>
			{/if}
		{/snippet}
	</Post>

	<section class="replies">
		<h2>{t.replies} {t.replies === 1 ? 'reply' : 'replies'}</h2>

		{#if data.pivot}
			<p><a href="?">↓ Jump to the latest replies</a></p>
		{/if}
		{#if olderPivot}
			<p>
				<a class="btn" href="?pivot={olderPivot}" onclick={showOlder} aria-disabled={loadingOlder}>
					{loadingOlder ? 'Loading…' : 'Show older replies'}
				</a>
			</p>
		{/if}
		{#if olderError}<p class="notice error">{olderError}</p>{/if}

		{#each replies as r (r.id)}
			<Post post={r} wiki={data.wiki} user={data.user} siteId={data.siteId} locked={t.isLocked} />
		{/each}
	</section>

	{#if !t.isLocked && !data.pivot}
		{#if data.user}
			<form
				class="composer"
				method="POST"
				action="?/reply"
				use:enhance={() => {
					sending = true;
					replyError = '';
					return async ({ result, update }) => {
						sending = false;
						if (result.type === 'failure') {
							replyError = String(result.data?.error ?? 'Could not post your reply.');
						} else {
							replyText = '';
							await update({ reset: false });
						}
					};
				}}
			>
				<input type="hidden" name="siteId" value={data.siteId} />
				<label for="reply" class="muted">Reply as <strong>{data.user}</strong></label>
				<textarea
					id="reply"
					class="input"
					name="text"
					rows="4"
					placeholder="Write a reply…"
					bind:value={replyText}
					onkeydown={(e) => {
						if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') e.currentTarget.form?.requestSubmit();
					}}
				></textarea>
				{#if replyError || (form && 'replyText' in form && form.error)}
					<p class="notice error">{replyError || form?.error}</p>
				{/if}
				<div class="row">
					<span class="muted hint">**bold**, *italic*, “- ” lists; links are detected automatically. Ctrl+Enter sends.</span>
					<button class="btn primary" disabled={sending || !replyText.trim()}>{sending ? 'Posting…' : 'Reply'}</button>
				</div>
			</form>
		{:else}
			<p class="notice"><a href="/{data.wiki}/login">Log in</a> to reply and upvote.</p>
		{/if}
	{/if}
</div>

<style>
	.wrap {
		max-width: 820px;
		margin: 0 auto;
	}
	.crumbs {
		font-size: 0.88rem;
		margin-bottom: 0.3rem;
	}
	h1 {
		margin-bottom: 0.6rem;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35em;
		margin: 0.6em 0 0;
	}
	.tag {
		font-size: 0.78rem;
		padding: 0.1em 0.6em;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		color: var(--muted);
	}
	.replies {
		margin-top: 1.5rem;
	}
	.replies h2 {
		font-size: 1rem;
		margin: 0 0 0.3rem;
	}
	.composer {
		display: grid;
		gap: 0.5em;
		margin: 1.5rem 0 3rem;
	}
	.composer textarea {
		resize: vertical;
		font-family: inherit;
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1em;
	}
	.hint {
		font-size: 0.8rem;
	}
</style>
