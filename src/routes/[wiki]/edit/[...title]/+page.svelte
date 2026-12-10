<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import WikiContent from '#lib/components/WikiContent.svelte';
	import DiffTable from '#lib/components/DiffTable.svelte';
	import { pageUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let text: string = $state(form?.text ?? data.text);
	// svelte-ignore state_referenced_locally
	let summary = $state(form?.summary ?? (data.oldid ? `Restore revision ${data.oldid}` : ''));
	// svelte-ignore state_referenced_locally
	let minor = $state(form?.minor ?? false);
	let tab: 'write' | 'preview' | 'changes' = $state('write');
	let previewHtml = $state('');
	let diffBody: string | undefined = $state();
	let tabError = $state('');
	let tabLoading = $state(false);
	let saving = $state(false);
	let textarea: HTMLTextAreaElement;

	// svelte-ignore state_referenced_locally
	const original = data.text;
	const dirty = $derived(text !== original);

	beforeNavigate((nav) => {
		if (dirty && !saving && nav.type !== 'form' && !confirm('Leave without saving your changes?')) {
			nav.cancel();
		}
	});

	async function post(path: string, body: unknown) {
		const res = await fetch(`/${data.wiki}/api/${path}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		});
		const out = await res.json();
		if (!res.ok || out.error) throw new Error(out.error ?? `HTTP ${res.status}`);
		return out;
	}

	async function show(which: typeof tab) {
		tab = which;
		tabError = '';
		if (which === 'write') return;
		tabLoading = true;
		try {
			if (which === 'preview') {
				previewHtml = (await post('preview', { title: data.title, text })).html;
			} else {
				const out = await post('changes', { baserevid: data.baserevid, text, section: data.section });
				diffBody = out.created ? undefined : out.body;
			}
		} catch (e) {
			tabError = (e as Error).message;
		} finally {
			tabLoading = false;
		}
	}

	/** Wrap the selection in markup (toolbar buttons). */
	function wrap(before: string, after = before, placeholder = 'text') {
		const { selectionStart: s, selectionEnd: e } = textarea;
		const sel = text.slice(s, e) || placeholder;
		text = text.slice(0, s) + before + sel + after + text.slice(e);
		requestAnimationFrame(() => {
			textarea.focus();
			textarea.setSelectionRange(s + before.length, s + before.length + sel.length);
		});
	}

	function onKey(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
			e.preventDefault();
			wrap("'''");
		} else if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
			e.preventDefault();
			wrap("''");
		} else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}
	}
</script>

<svelte:head>
	<title>Editing {data.title} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">
		{data.exists ? 'Editing' : 'Creating'}
		{#if data.section === 'new'}new topic on{:else if data.section !== undefined}section {data.section} of{/if}
	</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>

	{#if data.oldid}
		<p class="notice">You're editing an old version (revision {data.oldid}). Saving will restore it.</p>
	{/if}
	{#if !data.user}
		<p class="notice">
			You're not logged in. If you save, your <strong>IP address will be shown publicly</strong> in the
			page history. <a href="/{data.wiki}/login">Log in</a> to edit under your account.
		</p>
	{/if}
	{#if data.protectedLevel}
		<p class="notice">This page is protected (level: {data.protectedLevel}). Only some users can edit it.</p>
	{/if}
	{#if form?.error}
		<p class="notice error">{form.error}</p>
	{/if}

	<form
		method="post"
		action="?/save"
		use:enhance={() => {
			saving = true;
			return async ({ update, result }) => {
				await update({ reset: false });
				if (result.type !== 'redirect') saving = false;
			};
		}}
	>
		<input type="hidden" name="title" value={data.title} />
		<input type="hidden" name="section" value={data.section ?? ''} />
		<input type="hidden" name="basetimestamp" value={data.basetimestamp ?? ''} />
		<input type="hidden" name="starttimestamp" value={data.starttimestamp} />

		<div class="editor">
			<div class="tabs">
				<button type="button" class:on={tab === 'write'} onclick={() => show('write')}>Write</button>
				<button type="button" class:on={tab === 'preview'} onclick={() => show('preview')}>Preview</button>
				{#if data.exists && data.section !== 'new'}
					<button type="button" class:on={tab === 'changes'} onclick={() => show('changes')}>Changes</button>
				{/if}
				{#if tab === 'write'}
					<div class="tools">
						<button type="button" title="Bold (Ctrl+B)" onclick={() => wrap("'''")}><b>B</b></button>
						<button type="button" title="Italic (Ctrl+I)" onclick={() => wrap("''")}><i>I</i></button>
						<button type="button" title="Internal link" onclick={() => wrap('[[', ']]', 'Page name')}>[[ ]]</button>
						<button type="button" title="External link" onclick={() => wrap('[https://example.com ', ']', 'link text')}>↗</button>
						<button type="button" title="Heading" onclick={() => wrap('\n== ', ' ==\n', 'Heading')}>H</button>
						<button type="button" title="Template" onclick={() => wrap('{{', '}}', 'Template name')}>{'{{ }}'}</button>
						<button type="button" title="Reference" onclick={() => wrap('<ref>', '</ref>', 'source')}>ref</button>
					</div>
				{/if}
			</div>

			<textarea
				bind:this={textarea}
				bind:value={text}
				name="text"
				class:hidden={tab !== 'write'}
				spellcheck="true"
				onkeydown={onKey}
			></textarea>

			{#if tab !== 'write'}
				<div class="panel">
					{#if tabLoading}
						<p class="muted">Loading…</p>
					{:else if tabError}
						<p class="notice error">{tabError}</p>
					{:else if tab === 'preview'}
						<WikiContent html={previewHtml} />
					{:else if diffBody}
						<DiffTable body={diffBody} />
					{:else}
						<p class="muted">No changes yet.</p>
					{/if}
				</div>
			{/if}
		</div>

		<div class="savebar">
			<input class="input" name="summary" bind:value={summary} placeholder={data.section === 'new' ? 'Subject / headline' : 'Describe what you changed'}
				required={data.section === 'new'} maxlength="500" />
			<label class="minor"><input type="checkbox" name="minor" bind:checked={minor} /> Minor edit</label>
			<a class="btn" href={pageUrl(data.wiki, data.title)}>Cancel</a>
			<button class="btn primary" disabled={saving}>{saving ? 'Saving…' : data.exists ? 'Save changes' : 'Create page'}</button>
		</div>
		<p class="muted small">
			By saving you agree to license your contribution under the wiki's license (usually CC BY-SA).
			Ctrl+S saves.
		</p>
	</form>
</div>

<style>
	.wrap {
		max-width: 1100px;
		margin: 0 auto;
	}
	.crumb {
		margin: 0;
		font-size: 0.85rem;
	}
	h1 a {
		color: inherit;
	}
	.editor {
		margin-top: 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		overflow: hidden;
	}
	.tabs {
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 0.35rem 0.5rem 0;
		background: var(--surface-2);
		border-bottom: 1px solid var(--border);
	}
	.tabs > button {
		background: none;
		border: none;
		padding: 0.45em 0.9em;
		cursor: pointer;
		border-radius: 8px 8px 0 0;
		font-size: 0.88rem;
		color: var(--muted);
	}
	.tabs > button.on {
		background: var(--surface);
		color: var(--text);
		font-weight: 600;
	}
	.tools {
		margin-left: auto;
		display: flex;
		gap: 2px;
		padding-bottom: 0.35rem;
	}
	.tools button {
		background: none;
		border: 1px solid transparent;
		border-radius: 6px;
		min-width: 30px;
		height: 28px;
		padding: 0 0.4em;
		cursor: pointer;
		font-size: 0.8rem;
		font-family: var(--mono);
		color: var(--muted);
	}
	.tools button:hover {
		background: var(--surface);
		border-color: var(--border);
		color: var(--text);
	}
	textarea {
		display: block;
		width: 100%;
		min-height: 62vh;
		padding: 1rem;
		border: none;
		outline: none;
		resize: vertical;
		background: var(--surface);
		font-family: var(--mono);
		font-size: 0.86rem;
		line-height: 1.6;
		tab-size: 4;
	}
	textarea.hidden {
		display: none;
	}
	.panel {
		padding: 1rem 1.25rem;
		min-height: 62vh;
		max-height: 75vh;
		overflow: auto;
	}
	.savebar {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-top: 0.9rem;
		flex-wrap: wrap;
	}
	.savebar .input {
		flex: 1;
		min-width: 240px;
	}
	.minor {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.88rem;
		white-space: nowrap;
	}
	.small {
		font-size: 0.78rem;
	}
</style>
