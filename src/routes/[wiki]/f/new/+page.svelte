<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import PostBody from '#lib/components/discussions/PostBody.svelte';
	import { textToDoc } from '#lib/components/discussions/richtext.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let title = $state(form?.title ?? '');
	// svelte-ignore state_referenced_locally
	let text = $state(form?.text ?? '');
	// svelte-ignore state_referenced_locally
	let forumId = $state(form?.forumId || data.forumId || '');
	let sending = $state(false);
	let preview = $state(false);

	const doc = $derived(preview ? textToDoc(text) : null);

	beforeNavigate((nav) => {
		if ((title || text.trim()) && !sending && nav.type !== 'form' && !confirm('Discard this post?')) nav.cancel();
	});
</script>

<svelte:head>
	<title>New post · Discussions · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<nav class="crumbs muted"><a href="/{data.wiki}/f">Discussions</a> › New post</nav>
	<h1 class="page-title">New post</h1>

	{#if !data.user}
		<p class="notice">You need to <a href="/{data.wiki}/login">log in</a> to start a discussion.</p>
	{:else}
		<form
			method="POST"
			use:enhance={() => {
				sending = true;
				return async ({ update }) => {
					await update({ reset: false });
					sending = false;
				};
			}}
		>
			<input type="hidden" name="siteId" value={data.siteId} />
			<label>
				<span>Category</span>
				<select class="input" name="forumId" bind:value={forumId} required>
					{#each data.forums as f (f.id)}
						<option value={f.id}>{f.name}</option>
					{/each}
				</select>
			</label>
			<label>
				<span>Title</span>
				<input class="input title" name="title" bind:value={title} maxlength="200" required placeholder="Give it a title" />
			</label>
			<div class="body-head">
				<span>Body</span>
				<div class="tabs">
					<button type="button" class:active={!preview} onclick={() => (preview = false)}>Write</button>
					<button type="button" class:active={preview} onclick={() => (preview = true)}>Preview</button>
				</div>
			</div>
			{#if preview && doc}
				<div class="preview">
					<PostBody content={{ doc, raw: text, images: [], openGraphs: [] }} wiki={data.wiki} />
				</div>
			{/if}
			<textarea class="input" name="text" rows="12" bind:value={text} hidden={preview} placeholder="What do you want to talk about?"
			></textarea>
			<p class="muted hint">
				Each line is a paragraph. **bold**, *italic*, lines starting with “- ” or “1. ” make lists, ``` fences make a
				code block, and links are detected automatically. Image uploads aren't supported here.
			</p>
			{#if form?.error}<p class="notice error">{form.error}</p>{/if}
			<div class="row">
				<button class="btn primary" disabled={sending || !title.trim() || !text.trim()}>{sending ? 'Posting…' : 'Post'}</button>
				<a class="btn" href="/{data.wiki}/f">Cancel</a>
			</div>
		</form>
	{/if}
</div>

<style>
	.wrap {
		max-width: 760px;
		margin: 0 auto;
	}
	.crumbs {
		font-size: 0.88rem;
	}
	form {
		display: grid;
		gap: 0.9rem;
		margin-top: 1rem;
	}
	label {
		display: grid;
		gap: 0.3rem;
	}
	label > span,
	.body-head > span {
		font-weight: 600;
		font-size: 0.9rem;
	}
	.title {
		font-size: 1.15rem;
		font-family: var(--serif);
	}
	.body-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: -0.5rem;
	}
	.tabs {
		display: flex;
		gap: 0.2rem;
	}
	.tabs button {
		background: none;
		border: 1px solid transparent;
		border-radius: 6px;
		padding: 0.2em 0.7em;
		cursor: pointer;
		color: var(--muted);
		font-size: 0.85rem;
	}
	.tabs button.active {
		background: var(--surface-2);
		border-color: var(--border);
		color: var(--text);
	}
	textarea {
		resize: vertical;
		font-family: inherit;
	}
	.preview {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 0.8em 1em;
		background: var(--surface);
		min-height: 8em;
	}
	.hint {
		font-size: 0.8rem;
		margin: -0.4rem 0 0;
	}
	.row {
		display: flex;
		gap: 0.5rem;
	}
</style>
