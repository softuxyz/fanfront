<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from './Avatar.svelte';
	import PostBody from './PostBody.svelte';
	import UpvoteButton from './UpvoteButton.svelte';
	import { discussionsAction } from './api.ts';
	import { docToText } from './richtext.ts';
	import { discussionsUserUrl, fullDate, timeAgo, type DPost } from './types.ts';
	import type { Snippet } from 'svelte';
	import { wikiOrigin } from '#lib/wiki.ts';

	let {
		post: p,
		wiki,
		user,
		siteId,
		/** The thread title, when this is the first post (editing it edits the title too). */
		threadTitle,
		locked = false,
		extra
	}: {
		post: DPost;
		wiki: string;
		user?: string;
		siteId: string;
		threadTitle?: string;
		locked?: boolean;
		extra?: Snippet;
	} = $props();

	const mine = $derived(!!user && user === p.author.name);
	const first = $derived(threadTitle !== undefined);

	let editing = $state(false);
	let text = $state('');
	let title = $state('');
	let busy = $state(false);
	let err = $state('');
	let reported = $state(false);
	let menu: HTMLDetailsElement | undefined = $state();

	function startEdit() {
		text = docToText(p.content.doc, p.content.raw);
		title = threadTitle ?? '';
		editing = true;
		err = '';
		menu?.removeAttribute('open');
	}

	async function doReport() {
		menu?.removeAttribute('open');
		if (!confirm('Report this post to the wiki moderators?')) return;
		try {
			await discussionsAction(wiki, { action: 'report', postId: p.id });
			reported = true;
		} catch (e) {
			err = (e as Error).message;
		}
	}
</script>

<article class="post" class:first id="post-{p.id}">
	<header>
		<a class="who" href={discussionsUserUrl(wiki, p.author.id)}>
			<Avatar user={p.author} size={first ? 40 : 32} />
			<span class="name">{p.author.name}</span>
		</a>
		<time class="muted" datetime={new Date(p.created * 1000).toISOString()} title={fullDate(p.created)}
			>{timeAgo(p.created)}</time
		>
		{#if p.edited}<span class="muted" title="Edited {fullDate(p.edited)}">· edited</span>{/if}

		<details class="menu" bind:this={menu}>
				<summary aria-label="Post actions" title="More">⋯</summary>
				<div class="menu-list">
					{#if mine}
						<button onclick={startEdit}>Edit</button>
						<form
							method="POST"
							action="?/delete"
							use:enhance={({ cancel }) => {
								if (!confirm(first ? 'Delete this whole thread?' : 'Delete this reply?')) return cancel();
								busy = true;
								return async ({ result, update }) => {
									busy = false;
									if (result.type === 'failure') err = String(result.data?.error ?? 'Could not delete.');
									else await update();
								};
							}}
						>
							<input type="hidden" name="postId" value={p.id} />
							<input type="hidden" name="threadId" value={p.threadId} />
							{#if first}<input type="hidden" name="whole" value="1" />{/if}
							<button class="danger" disabled={busy}>Delete</button>
						</form>
					{/if}
					{#if user && !mine}
						<button onclick={doReport} disabled={reported || p.hasReported}
							>{reported || p.hasReported ? 'Reported' : 'Report'}</button
						>
					{/if}
					<a href="{wikiOrigin(wiki)}/f/p/{p.threadId}/r/{p.id}" target="_blank" rel="noopener noreferrer"
						>View on Fandom</a
					>
				</div>
		</details>
	</header>

	{#if editing}
		<form
			class="edit"
			method="POST"
			action="?/edit"
			use:enhance={() => {
				busy = true;
				err = '';
				return async ({ result, update }) => {
					busy = false;
					if (result.type === 'failure') err = String(result.data?.error ?? 'Could not save.');
					else {
						editing = false;
						await update({ reset: false });
					}
				};
			}}
		>
			<input type="hidden" name="postId" value={p.id} />
			<input type="hidden" name="threadId" value={p.threadId} />
			<input type="hidden" name="siteId" value={siteId} />
			<input type="hidden" name="contentImages" value={JSON.stringify(p.attachments.contentImages)} />
			{#if first}
				<input class="input" name="title" bind:value={title} required maxlength="200" placeholder="Title" />
				<input type="hidden" name="first" value="1" />
			{/if}
			<textarea class="input" name="text" bind:value={text} rows="8" required></textarea>
			{#if p.content.images.length}
				<p class="muted hint">Lines like “[image 1]” keep the post's existing images; delete a line to drop that image.</p>
			{/if}
			<div class="row">
				<button class="btn primary" disabled={busy || !text.trim()}>{busy ? 'Saving…' : 'Save'}</button>
				<button type="button" class="btn" onclick={() => (editing = false)}>Cancel</button>
			</div>
		</form>
	{:else}
		<PostBody content={p.content} {wiki} />
	{/if}

	{@render extra?.()}

	{#if err}<p class="notice error">{err}</p>{/if}

	<footer>
		{#if !locked || p.upvotes}
			<UpvoteButton {wiki} postId={p.id} count={p.upvotes} upvoted={p.hasUpvoted} user={locked ? undefined : user} />
		{/if}
	</footer>
</article>

<style>
	.post {
		padding: 0.9em 0;
		border-bottom: 1px solid var(--border);
	}
	.post.first {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 1.1em 1.3em;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.5em;
		font-size: 0.88rem;
		margin-bottom: 0.5em;
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 0.5em;
		color: var(--text);
		font-weight: 600;
	}
	.menu {
		margin-left: auto;
		position: relative;
	}
	.menu summary {
		list-style: none;
		cursor: pointer;
		padding: 0 0.5em;
		border-radius: 6px;
		color: var(--muted);
		font-size: 1.1rem;
		line-height: 1.4;
	}
	.menu summary::-webkit-details-marker {
		display: none;
	}
	.menu summary:hover {
		background: var(--surface-2);
	}
	.menu-list {
		position: absolute;
		right: 0;
		top: 100%;
		z-index: 10;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 6px 20px rgb(0 0 0 / 0.12);
		min-width: 150px;
		padding: 0.3em;
		display: flex;
		flex-direction: column;
	}
	.menu-list form {
		display: contents;
	}
	.menu-list button,
	.menu-list a {
		text-align: left;
		background: none;
		border: none;
		padding: 0.4em 0.7em;
		border-radius: 6px;
		cursor: pointer;
		color: var(--text);
		font-size: 0.88rem;
	}
	.menu-list button:hover,
	.menu-list a:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	.menu-list .danger {
		color: var(--link-new);
	}
	.edit {
		display: grid;
		gap: 0.5em;
	}
	.edit textarea {
		resize: vertical;
		font-family: inherit;
	}
	.hint {
		font-size: 0.8rem;
		margin: 0;
	}
	.row {
		display: flex;
		gap: 0.5em;
	}
	footer {
		display: flex;
		align-items: center;
		gap: 0.8em;
		margin-top: 0.5em;
	}
</style>
