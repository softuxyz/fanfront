<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate, pageUrl, titleToPath } from '#lib/wiki.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);

	const presets = [
		'',
		'Spam',
		'Vandalism',
		'Housekeeping',
		'Author request',
		'Duplicate page',
		'Unused redirect',
		'Broken redirect',
		'Not relevant to this wiki',
		'Copyright violation'
	];
</script>

<svelte:head>
	<title>Delete {data.title} · {data.site.name}</title>
</svelte:head>

<div class="tool-wrap">
	<p class="muted tool-crumb">Delete</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>

	{#if !data.exists}
		<p class="notice">This page doesn't exist (maybe it was already deleted).</p>
	{:else}
		{#if !data.user}
			<p class="notice">You need to <a href="/{data.wiki}/login">log in</a> to delete pages.</p>
		{:else}
			<p class="notice">Only administrators can delete pages. Deleted pages can be restored by an administrator.</p>
		{/if}
		<p class="muted">
			{data.isRedirect ? 'Redirect' : 'Page'} of {data.length?.toLocaleString()} bytes{#if data.latest}, last edited by
				{data.latest.user} on {formatDate(data.latest.timestamp)}{/if}.
		</p>
		{#if data.backlinks}
			<p class="notice">
				<a href="/{data.wiki}/links/{titleToPath(data.title)}">{data.backlinks}{data.moreBacklinks ? '+' : ''} pages</a> link
				here and will have a broken link.
			</p>
		{/if}
		{#if form?.error}<p class="notice error">{form.error}</p>{/if}

		<form
			method="post"
			class="tool-form"
			use:enhance={() => {
				busy = true;
				return async ({ update, result }) => {
					await update({ reset: false });
					if (result.type !== 'redirect') busy = false;
				};
			}}
		>
			<label class="field">
				Reason
				<select class="input" name="preset" value={form?.preset ?? ''}>
					{#each presets as p (p)}<option value={p}>{p || 'Other reason (type below)'}</option>{/each}
				</select>
			</label>
			<label class="field">
				Details
				<input class="input" name="reason" maxlength="500" value={form?.reason ?? ''} placeholder="Optional extra explanation" />
			</label>
			<div class="checks">
				{#if data.hasTalk}
					<label><input type="checkbox" name="deletetalk" /> Also delete the talk page</label>
				{/if}
				<label><input type="checkbox" name="watch" /> Watch this page</label>
			</div>
			<div class="buttons">
				<button class="btn primary" disabled={busy || !data.user}>{busy ? 'Deleting…' : 'Delete page'}</button>
				<a class="btn" href={pageUrl(data.wiki, data.title)}>Cancel</a>
			</div>
		</form>
	{/if}
</div>
