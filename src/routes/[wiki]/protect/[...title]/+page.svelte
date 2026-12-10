<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDate, pageUrl } from '#lib/wiki.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);

	const levelNames: Record<string, string> = {
		'': 'Allow all users',
		autoconfirmed: 'Allow only autoconfirmed users',
		sysop: 'Allow only administrators'
	};
	const typeNames: Record<string, string> = { edit: 'Edit', move: 'Move', create: 'Create', upload: 'Upload' };

	const cur = (t: string) => data.current.find((p) => p.type === t);
	// Keep a current level that isn't in the wiki's standard list (e.g. Fandom staff levels) selectable,
	// so saving doesn't silently lower it.
	const levelsFor = (t: string) => {
		const c = cur(t)?.level;
		return c && !data.levels.includes(c) ? [...data.levels, c] : data.levels;
	};
	const exp = (e: string) => (e === 'infinity' ? 'indefinite' : formatDate(e));

	// Per-type state: chosen level and expiry choice.
	// svelte-ignore state_referenced_locally
	let levels: Record<string, string> = $state(Object.fromEntries(data.types.map((t) => [t, cur(t)?.level ?? ''])));
	// svelte-ignore state_referenced_locally
	let expiries: Record<string, string> = $state(
		Object.fromEntries(data.types.map((t) => [t, cur(t) ? 'existing' : 'infinite']))
	);
	const canCascade = $derived(data.types.every((t) => t !== 'edit' || data.cascadingLevels.includes(levels[t])));
</script>

<svelte:head>
	<title>Protect {data.title} · {data.site.name}</title>
</svelte:head>

<div class="tool-wrap">
	<p class="muted tool-crumb">{data.exists ? 'Protect' : 'Protect title (prevent creation)'}</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>

	{#if !data.user}
		<p class="notice">You need to <a href="/{data.wiki}/login">log in</a> to protect pages.</p>
	{:else}
		<p class="notice">Only administrators can change protection.</p>
	{/if}
	{#if data.cascaded.length}
		<p class="notice">
			This page is also protected because it's included in a cascade-protected page:
			{#each data.cascaded as c, i (i)}<a href={pageUrl(data.wiki, c.source ?? '')}>{c.source}</a> ({c.type}={c.level}) {/each}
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
		<input type="hidden" name="types" value={data.types.join('|')} />
		{#each data.types as t (t)}
			<fieldset>
				<legend>{typeNames[t] ?? t}</legend>
				{#if cur(t)}
					<p class="muted tool-small">Currently: {cur(t)?.level}, expires {exp(cur(t)?.expiry ?? '')}</p>
				{/if}
				<div class="row">
					<select class="input" name="level-{t}" bind:value={levels[t]} aria-label="{typeNames[t] ?? t} level">
						{#each levelsFor(t) as l (l)}<option value={l}>{levelNames[l] ?? `Allow only ${l}`}</option>{/each}
					</select>
					<select class="input" name="expiry-{t}" bind:value={expiries[t]} aria-label="{typeNames[t] ?? t} expiry" disabled={!levels[t]}>
						{#if cur(t)}<option value={cur(t)?.expiry}>Keep current expiry</option>{/if}
						{#each data.expiries as e (e.value)}<option value={e.value}>{e.label}</option>{/each}
						<option value="other">Other…</option>
					</select>
					{#if expiries[t] === 'other'}
						<input class="input" name="expiry-other-{t}" placeholder="e.g. 10 days, 2027-06-01" />
					{/if}
				</div>
			</fieldset>
		{/each}
		<label class="field">
			Reason
			<input class="input" name="reason" maxlength="500" value={form?.reason ?? ''} placeholder="e.g. Persistent vandalism" />
		</label>
		<div class="checks">
			{#if data.exists}
				<label>
					<input type="checkbox" name="cascade" disabled={!canCascade} />
					Cascade: also protect pages included in this page {#if !canCascade}<span class="muted">(needs edit level {data.cascadingLevels.join(' or ')})</span>{/if}
				</label>
			{/if}
			<label><input type="checkbox" name="watch" /> Watch this page</label>
		</div>
		<div class="buttons">
			<button class="btn primary" disabled={busy || !data.user}>{busy ? 'Saving…' : 'Confirm protection'}</button>
			<a class="btn" href={pageUrl(data.wiki, data.title)}>Cancel</a>
		</div>
	</form>
</div>

<style>
	fieldset {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.6rem 0.9rem 0.8rem;
		margin: 0;
	}
	legend {
		font-weight: 600;
		padding: 0 0.3em;
	}
	.row {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.row .input {
		width: auto;
		flex: 1;
		min-width: 180px;
	}
</style>
