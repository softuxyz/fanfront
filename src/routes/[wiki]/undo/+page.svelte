<script lang="ts">
	import { enhance } from '$app/forms';
	import DiffTable from '#lib/components/DiffTable.svelte';
	import { formatDate, historyUrl, pageUrl, userUrl } from '#lib/wiki.ts';
	import '#lib/components/tools/tools.css';
	import type { SubmitFunction } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);

	const submit: SubmitFunction = () => {
		busy = true;
		return async ({ update, result }) => {
			await update({ reset: false });
			if (result.type !== 'redirect') busy = false;
		};
	};
</script>

<svelte:head>
	<title>Undo edit: {data.title} · {data.site.name}</title>
</svelte:head>

<div class="tool-wrap wide">
	<p class="muted tool-crumb">Undo {data.range ? 'edits' : 'edit'} to · <a href={historyUrl(data.wiki, data.title)}>history</a></p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>

	<p>
		Undoing {data.range ? `all edits after revision ${data.after} up to` : ''} revision <a href="/{data.wiki}/diff?to={data.rev}">{data.rev}</a> by
		<a href={userUrl(data.wiki, data.revUser)}>{data.revUser}</a>
		<span class="muted">({formatDate(data.revTimestamp)}{data.revComment ? `: ${data.revComment}` : ''})</span>.
		{#if !data.isLatest}
			<br /><span class="muted">Later edits exist; the undo only works if they don't touch the same lines.</span>
		{/if}
	</p>

	{#if !data.after}
		<p class="notice">This revision created the page, so there is nothing to undo it to. Delete the page instead.</p>
	{:else}
		{#if !data.user}
			<p class="notice">
				You're not logged in. If you undo this, your <strong>IP address will be shown publicly</strong> in the
				page history. <a href="/{data.wiki}/login">Log in</a> to edit under your account.
			</p>
		{/if}
		{#if form?.error}<p class="notice error">{form.error}</p>{/if}

		<h2 class="sub">Changes that will be made</h2>
		{#if data.body}
			<DiffTable body={data.body} />
		{:else}
			<p class="notice">No difference.</p>
		{/if}

		<form method="post" action="?/undo" class="tool-form" use:enhance={submit}>
			<input type="hidden" name="title" value={data.title} />
			<input type="hidden" name="rev" value={data.rev} />
			<input type="hidden" name="after" value={data.after} />
			<label class="field">
				Edit summary
				<input class="input" name="summary" maxlength="500" value={form?.summary ?? ''} placeholder="Leave empty for the standard “Undo revision …” summary" />
			</label>
			<div class="buttons">
				<button class="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Undo'}</button>
				{#if data.canRollback}
					<button class="btn" formaction="?/rollback" disabled={busy} title="Revert all consecutive edits by {data.revUser}">
						Roll back all edits by {data.revUser}
					</button>
				{/if}
				<a class="btn" href={historyUrl(data.wiki, data.title)}>Cancel</a>
			</div>
			<input type="hidden" name="user" value={data.revUser} />
		</form>
	{/if}
</div>

<style>
	.sub {
		font-size: 1.1rem;
		margin: 1.5rem 0 0.5rem;
	}
</style>
