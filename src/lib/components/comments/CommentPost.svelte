<script lang="ts">
	import type { Post } from './types.ts';
	import { formatDate, pageUrl } from '#lib/wiki.ts';
	import Avatar from './Avatar.svelte';
	import PostBody from './PostBody.svelte';
	import Composer from './Composer.svelte';

	let {
		wiki,
		post,
		user,
		reply = false,
		onreply,
		onedit,
		ondelete,
		onvote
	}: {
		wiki: string;
		post: Post;
		user?: string;
		reply?: boolean;
		onreply?: () => void;
		onedit: (text: string) => Promise<void>;
		ondelete: () => Promise<void>;
		onvote: () => void;
	} = $props();

	let editing = $state(false);
	let deleting = $state(false);
	let err = $state('');

	async function del() {
		if (!confirm(reply ? 'Delete this reply?' : 'Delete this comment and all of its replies?')) return;
		deleting = true;
		err = '';
		try {
			await ondelete();
		} catch (e) {
			err = (e as Error).message;
			deleting = false;
		}
	}
</script>

<div class="post" class:reply class:deleting>
	<Avatar name={post.author.name} src={post.author.avatar} size={reply ? 28 : 36} />
	<div class="main">
		<div class="meta">
			<a class="author" href={pageUrl(wiki, `User:${post.author.name}`)}>{post.author.name}</a>
			<time class="muted" datetime={post.created}>{formatDate(post.created)}</time>
			{#if post.editedBy}<span class="muted" title="Edited by {post.editedBy}">· edited</span>{/if}
		</div>

		{#if editing}
			<Composer
				initial={post.text}
				submitLabel="Save"
				autofocus
				onsubmit={async (t) => {
					await onedit(t);
					editing = false;
				}}
				oncancel={() => (editing = false)}
			/>
		{:else}
			<PostBody html={post.html} />
		{/if}

		{#if err}<p class="notice error">{err}</p>{/if}

		{#if !editing}
			<div class="actions">
				<button
					class="act vote"
					class:on={post.upvoted}
					onclick={onvote}
					disabled={!user}
					aria-pressed={post.upvoted}
					title={user ? (post.upvoted ? 'Remove your upvote' : 'Upvote') : 'Log in to upvote'}
				>
					<span aria-hidden="true">{post.upvoted ? '▲' : '△'}</span>
					{post.upvotes}
				</button>
				{#if user && onreply}
					<button class="act" onclick={onreply}>Reply</button>
				{/if}
				{#if user && post.canEdit && !post.rich}
					<button class="act" onclick={() => (editing = true)}>Edit</button>
				{/if}
				{#if user && post.canDelete}
					<button class="act" onclick={del} disabled={deleting}>Delete</button>
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.post {
		display: flex;
		gap: 0.7em;
		align-items: flex-start;
	}
	.post.deleting {
		opacity: 0.5;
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
		margin-bottom: 0.2em;
	}
	.author {
		font-weight: 600;
		color: var(--text);
	}
	.reply .main {
		font-size: 0.95rem;
	}
	.actions {
		display: flex;
		gap: 0.3em;
		margin-top: 0.35em;
	}
	.act {
		border: none;
		background: none;
		padding: 0.15em 0.45em;
		border-radius: 6px;
		color: var(--muted);
		font-size: 0.84rem;
		cursor: pointer;
	}
	.act:hover:not(:disabled) {
		background: var(--surface-2);
		color: var(--text);
	}
	.act:disabled {
		cursor: default;
	}
	.vote.on {
		color: var(--accent);
	}
	.notice {
		margin: 0.4em 0 0;
	}
</style>
