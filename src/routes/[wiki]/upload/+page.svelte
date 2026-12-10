<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { pageUrl } from '#lib/wiki.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
	// svelte-ignore state_referenced_locally
	let filename = $state(form?.filename ?? data.target);
	let preview = $state('');
	let tooBig = $state(false);

	const fileNs = $derived(data.site.namespaces[6] || 'File');
	const groups = $derived.by(() => {
		const out: { name: string; items: { template: string; label: string }[] }[] = [];
		for (const l of data.licenses) {
			if (l.group !== undefined) out.push({ name: l.group, items: [] });
			else if (l.template) {
				if (!out.length) out.push({ name: '', items: [] });
				out[out.length - 1].items.push({ template: l.template, label: l.label });
			}
		}
		return out.filter((g) => g.items.length);
	});

	function onFile(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (preview) URL.revokeObjectURL(preview);
		preview = file && file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
		tooBig = !!(file && data.maxSize && file.size > data.maxSize);
		if (file && !data.reupload && !filename) filename = file.name;
	}

	const submit: SubmitFunction = () => {
		busy = true;
		return async ({ update, result }) => {
			await update({ reset: false });
			if (result.type !== 'redirect') busy = false;
		};
	};
	const mb = (n: number) => `${(n / 1024 / 1024).toFixed(0)} MB`;
</script>

<svelte:head>
	<title>Upload a file · {data.site.name}</title>
</svelte:head>

<div class="tool-wrap">
	<p class="muted tool-crumb">{data.reupload ? 'Upload a new version of' : 'Upload'}</p>
	<h1 class="page-title">
		{#if data.reupload}<a href={pageUrl(data.wiki, `${fileNs}:${data.target}`)}>{fileNs}:{data.target}</a>{:else}Upload a file{/if}
	</h1>

	{#if !data.user}
		<p class="notice">You need to <a href="/{data.wiki}/login">log in</a> to upload files.</p>
	{/if}
	{#if !data.uploadsEnabled}
		<p class="notice error">Uploads are disabled on this wiki.</p>
	{/if}
	{#if form?.error}<p class="notice error">{form.error}</p>{/if}

	{#if form?.warnings?.length}
		<div class="notice">
			<strong>Fandom has some warnings about this upload:</strong>
			<ul>
				{#each form.warnings as w, i (i)}
					<li>
						{w.text}
						{#if w.file}<a href={pageUrl(data.wiki, `${fileNs}:${w.file.replace(/_/g, ' ')}`)} target="_blank">{w.file.replace(/_/g, ' ')}</a>{/if}
					</li>
				{/each}
			</ul>
			{#if form.filekey}
				<form method="post" action="?/finish" use:enhance={submit} class="inline">
					<input type="hidden" name="filekey" value={form.filekey} />
					<input type="hidden" name="filename" value={form.filename} />
					<input type="hidden" name="text" value={form.text ?? ''} />
					<input type="hidden" name="comment" value={form.comment} />
					<button class="btn primary" disabled={busy}>{busy ? 'Uploading…' : 'Upload anyway'}</button>
					<span class="muted tool-small">…or change the name / file below and try again.</span>
				</form>
			{/if}
		</div>
	{/if}

	{#if data.existing && data.reupload}
		<figure class="existing">
			{#if data.existing.mime.startsWith('image/')}
				<img src={data.existing.thumburl ?? data.existing.url} alt="" referrerpolicy="no-referrer" />
			{/if}
			<figcaption class="muted">Current version · {data.existing.mime}</figcaption>
		</figure>
	{/if}

	<form method="post" action="?/upload" enctype="multipart/form-data" class="tool-form" use:enhance={submit}>
		<input type="hidden" name="reupload" value={data.reupload ? '1' : ''} />
		<label class="field">
			File
			<input class="input" type="file" name="file" required accept={data.extensions.map((e) => '.' + e).join(',')} onchange={onFile} />
			<span class="muted tool-small">
				Allowed: {data.extensions.join(', ')}{#if data.maxSize} · max {mb(data.maxSize)}{/if}
			</span>
		</label>
		{#if tooBig}<p class="notice error">This file is larger than the wiki allows.</p>{/if}
		{#if preview}<img class="preview" src={preview} alt="Preview of the chosen file" />{/if}

		<label class="field">
			Name on the wiki
			<div class="prefixed">
				<span class="muted">{fileNs}:</span>
				<input class="input" name="filename" bind:value={filename} readonly={data.reupload} placeholder="Example.png" />
			</div>
		</label>

		{#if !data.reupload}
			<label class="field">
				Description
				<textarea class="input" name="description" rows="5" placeholder="What is this file, where is it from?">{form?.description ?? ''}</textarea>
			</label>
			<label class="field">
				License
				<select class="input" name="license" value={form?.license ?? ''}>
					<option value="">None selected</option>
					{#each groups as g, gi (gi)}
						<optgroup label={g.name || 'Licenses'}>
							{#each g.items as l, li (li)}<option value={l.template}>{l.label}</option>{/each}
						</optgroup>
					{/each}
				</select>
				<span class="muted tool-small">Adds the license template to the file page. Choose “None” to write it in the description yourself.</span>
			</label>
		{/if}
		<label class="field">
			{data.reupload ? 'What changed in this version?' : 'Upload summary (optional)'}
			<input class="input" name="comment" maxlength="500" value={form?.comment ?? ''} />
		</label>
		<div class="checks">
			<label><input type="checkbox" name="ignorewarnings" /> Ignore warnings (duplicates, existing file…)</label>
			<label><input type="checkbox" name="watch" /> Watch this file</label>
		</div>
		<div class="buttons">
			<button class="btn primary" disabled={busy || !data.user || tooBig}>{busy ? 'Uploading…' : 'Upload'}</button>
		</div>
	</form>
</div>

<style>
	.prefixed {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.preview,
	.existing img {
		max-width: 300px;
		max-height: 240px;
		border-radius: var(--radius);
		border: 1px solid var(--border);
		object-fit: contain;
	}
	.existing {
		margin: 1rem 0 0;
	}
	.inline {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}
	textarea.input {
		resize: vertical;
		font-family: inherit;
	}
</style>
