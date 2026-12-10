<script lang="ts">
	import CommentPost from '#lib/components/comments/CommentPost.svelte';
	import Composer from '#lib/components/comments/Composer.svelte';
	import type { CommentThread, CommentsPage, Post } from '#lib/components/comments/types.ts';

	let { wiki, title, pageid, user }: { wiki: string; title: string; pageid: number; user?: string } = $props();

	const SHOWN_REPLIES = 3;

	let root: HTMLElement;
	let status: 'idle' | 'loading' | 'ready' | 'disabled' | 'error' = $state('idle');
	let error = $state('');
	let threads: CommentThread[] = $state([]);
	let total = $state(0);
	let hasMore = $state(false);
	let readOnly = $state(false);
	let page = 0;
	let loadingMore = $state(false);
	let replyingTo: string | undefined = $state();
	let expanded: Record<string, boolean> = $state({});

	const api = $derived(`/${wiki}/api/comments`);

	async function fetchPage(p: number): Promise<CommentsPage & { disabled?: boolean }> {
		const res = await fetch(`${api}?title=${encodeURIComponent(title)}&page=${p}`);
		const d = await res.json().catch(() => ({}));
		if (!res.ok || d.error) throw new Error(d.error ?? d.message ?? `HTTP ${res.status}`);
		return d;
	}

	async function load() {
		status = 'loading';
		try {
			const d = await fetchPage(0);
			if (d.disabled) {
				status = 'disabled';
				return;
			}
			page = 0;
			threads = d.threads;
			total = d.total;
			hasMore = d.hasMore;
			readOnly = d.readOnly;
			status = 'ready';
		} catch (e) {
			error = (e as Error).message;
			status = 'error';
		}
	}

	async function more() {
		loadingMore = true;
		try {
			const d = await fetchPage(page + 1);
			page += 1;
			const have = new Set(threads.map((t) => t.id));
			threads.push(...d.threads.filter((t) => !have.has(t.id)));
			hasMore = d.hasMore;
			total = d.total;
		} catch (e) {
			error = (e as Error).message;
		} finally {
			loadingMore = false;
		}
	}

	// Load lazily, when the comments section comes near the viewport. Reset
	// when the article changes (client-side navigation reuses the component).
	$effect(() => {
		void pageid;
		void title;
		status = 'idle';
		threads = [];
		replyingTo = undefined;
		expanded = {};
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					io.disconnect();
					load();
				}
			},
			{ rootMargin: '600px 0px' }
		);
		io.observe(root);
		return () => io.disconnect();
	});

	async function write(body: Record<string, unknown>) {
		const res = await fetch(api, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ title, ...body })
		});
		const d = await res.json().catch(() => ({}));
		if (!res.ok || d.error) throw new Error(d.error ?? d.message ?? `HTTP ${res.status}`);
		return d;
	}

	function replaceThread(id: string, t: CommentThread | null) {
		const i = threads.findIndex((x) => x.id === id);
		if (i < 0) return;
		if (t) threads[i] = t;
		else {
			threads.splice(i, 1);
			total = Math.max(0, total - 1);
		}
	}

	async function postNew(text: string) {
		const d = await write({ action: 'post', text });
		const fresh: CommentThread[] = d.page.threads;
		const have = new Set(threads.map((t) => t.id));
		threads.unshift(...fresh.filter((t) => !have.has(t.id)));
		total = d.page.total;
	}

	async function reply(thread: CommentThread, text: string) {
		const d = await write({ action: 'reply', threadId: thread.id, text });
		replaceThread(thread.id, d.thread);
		expanded[thread.id] = true;
		replyingTo = undefined;
	}

	async function edit(thread: CommentThread, post: Post, text: string) {
		const d = await write({ action: 'edit', threadId: thread.id, postId: post.id, text });
		replaceThread(thread.id, d.thread);
	}

	async function remove(thread: CommentThread, post: Post) {
		const d = await write({ action: 'delete', threadId: thread.id, postId: post.id });
		// Deleting the first post removes the whole thread.
		replaceThread(thread.id, post.id === thread.first.id ? null : d.thread);
	}

	async function vote(post: Post) {
		if (!user) return;
		const up = !post.upvoted;
		post.upvoted = up;
		post.upvotes += up ? 1 : -1;
		try {
			await write({ action: up ? 'upvote' : 'unvote', postId: post.id });
		} catch (e) {
			post.upvoted = !up;
			post.upvotes += up ? -1 : 1;
			alert(`Couldn't ${up ? 'upvote' : 'remove upvote'}: ${(e as Error).message}`);
		}
	}
</script>

<section class="comments" bind:this={root} class:hidden={status === 'disabled'} aria-label="Comments">
	{#if status !== 'disabled'}
		<h2>
			Comments
			{#if status === 'ready'}<span class="count">{total}</span>{/if}
		</h2>

		{#if status === 'idle' || status === 'loading'}
			<p class="muted">Loading comments…</p>
		{:else if status === 'error'}
			<p class="notice error">
				Couldn't load comments: {error}
				<button class="btn" onclick={load}>Retry</button>
			</p>
		{:else}
			{#if readOnly}
				<p class="notice">Comments are read-only right now.</p>
			{:else if user}
				<Composer placeholder="Write a comment…" onsubmit={postNew} />
			{:else}
				<p class="muted"><a href="/{wiki}/login">Log in</a> to join the discussion.</p>
			{/if}

			{#if threads.length === 0}
				<p class="muted empty">No comments yet.</p>
			{/if}

			<ul class="threads">
				{#each threads as t (t.id)}
					{@const hidden = expanded[t.id] ? 0 : Math.max(0, t.replies.length - SHOWN_REPLIES)}
					<li class="thread">
						<CommentPost
							{wiki}
							{user}
							post={t.first}
							onreply={readOnly ? undefined : () => (replyingTo = replyingTo === t.id ? undefined : t.id)}
							onedit={(text) => edit(t, t.first, text)}
							ondelete={() => remove(t, t.first)}
							onvote={() => vote(t.first)}
						/>
						{#if t.replies.length || replyingTo === t.id}
							<div class="replies">
								{#if hidden}
									<button class="show-more" onclick={() => (expanded[t.id] = true)}>
										Show {hidden} earlier {hidden === 1 ? 'reply' : 'replies'}
									</button>
								{/if}
								{#each t.replies.slice(hidden) as r (r.id)}
									<CommentPost
										{wiki}
										{user}
										post={r}
										reply
										onreply={readOnly ? undefined : () => (replyingTo = t.id)}
										onedit={(text) => edit(t, r, text)}
										ondelete={() => remove(t, r)}
										onvote={() => vote(r)}
									/>
								{/each}
								{#if replyingTo === t.id}
									<Composer
										placeholder="Write a reply…"
										submitLabel="Reply"
										autofocus
										onsubmit={(text) => reply(t, text)}
										oncancel={() => (replyingTo = undefined)}
									/>
								{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ul>

			{#if hasMore}
				<div class="more">
					<button class="btn" onclick={more} disabled={loadingMore}>
						{loadingMore ? 'Loading…' : 'Load more comments'}
					</button>
				</div>
			{/if}
		{/if}
	{/if}
</section>

<style>
	.comments {
		margin-top: 3rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--border);
		max-width: 760px;
	}
	.comments.hidden {
		margin: 0;
		padding: 0;
		border: none;
	}
	h2 {
		font-family: var(--serif);
		font-weight: 600;
		font-size: 1.5rem;
		margin: 0 0 1rem;
		display: flex;
		align-items: center;
		gap: 0.5em;
	}
	.count {
		font-family: var(--font);
		font-size: 0.85rem;
		font-weight: 600;
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 0.05em 0.6em;
		color: var(--muted);
	}
	.threads {
		list-style: none;
		padding: 0;
		margin: 1.2rem 0 0;
	}
	.thread {
		padding: 1rem 0;
		border-bottom: 1px solid var(--border);
	}
	.thread:first-child {
		border-top: 1px solid var(--border);
	}
	.replies {
		margin: 0.8rem 0 0 calc(36px + 0.7em);
		padding-left: 0.9rem;
		border-left: 2px solid var(--border);
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.show-more {
		align-self: flex-start;
		border: none;
		background: none;
		padding: 0;
		color: var(--link);
		cursor: pointer;
		font-size: 0.88rem;
	}
	.show-more:hover {
		text-decoration: underline;
	}
	.empty {
		margin-top: 1rem;
	}
	.more {
		display: flex;
		justify-content: center;
		margin-top: 1.2rem;
	}
	@media (max-width: 600px) {
		.replies {
			margin-left: 0.6rem;
		}
	}
</style>
