<script lang="ts">
	import { enhance } from '$app/forms';
	import { pageUrl } from '#lib/wiki.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>Move {data.title} · {data.site.name}</title>
</svelte:head>

<div class="tool-wrap">
	<p class="muted tool-crumb">Move / rename</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>

	{#if !data.exists}
		<p class="notice">This page doesn't exist, so it can't be moved.</p>
	{:else}
		{#if !data.user}
			<p class="notice">You need to <a href="/{data.wiki}/login">log in</a> to move pages.</p>
		{/if}
		{#if data.moveProtection}
			<p class="notice">This page is move-protected (level: {data.moveProtection}).</p>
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
				New title
				<input class="input" name="to" required value={form?.to ?? data.title} />
			</label>
			<label class="field">
				Reason
				<input class="input" name="reason" maxlength="500" value={form?.reason ?? ''} placeholder="Why are you moving it?" />
			</label>
			<div class="checks">
				<label><input type="checkbox" name="redirect" checked /> Leave a redirect behind</label>
				{#if data.hasTalk}
					<label><input type="checkbox" name="movetalk" checked /> Also move the talk page</label>
				{/if}
				{#if data.hasSubpages}
					<label><input type="checkbox" name="movesubpages" checked /> Also move subpages</label>
				{/if}
				<label><input type="checkbox" name="watch" /> Watch both pages</label>
			</div>
			<p class="muted tool-small">
				Not leaving a redirect needs the “suppressredirect” right; without it a redirect is always left.
			</p>
			<div class="buttons">
				<button class="btn primary" disabled={busy || !data.user}>{busy ? 'Moving…' : 'Move page'}</button>
				<a class="btn" href={pageUrl(data.wiki, data.title)}>Cancel</a>
			</div>
		</form>
	{/if}
</div>
