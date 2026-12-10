<script lang="ts">
	import { enhance } from '$app/forms';
	import ChangeRow from '#lib/components/ChangeRow.svelte';
	import { pageUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let selected = $state<string[]>([]);
	let busy = $state(false);

	const titles = $derived(data.needLogin ? [] : data.titles);
	const allSelected = $derived(titles.length > 0 && selected.length === titles.length);

	function toggleAll() {
		selected = allSelected ? [] : titles.map((t) => t.title);
	}
</script>

<svelte:head>
	<title>Watchlist · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<div class="head">
		<h1 class="page-title">{data.manage ? 'Edit watchlist' : 'Watchlist'}</h1>
		{#if !data.needLogin}
			<div class="actions">
				{#if data.manage}
					<a class="btn" href="/{data.wiki}/watchlist">← Recent changes</a>
				{:else}
					<a class="btn" href={data.showBots ? '?' : '?bots'}>{data.showBots ? 'Hide' : 'Show'} bots</a>
					<a class="btn" href="?view=manage">Manage pages</a>
				{/if}
			</div>
		{/if}
	</div>

	{#if data.needLogin}
		<p class="notice">
			Your watchlist lives on your Fandom account. <a href="/{data.wiki}/login">Log in</a> to see changes to
			pages you watch.
		</p>
	{:else if data.manage}
		{#if form?.error}
			<p class="notice error">{form.error}</p>
		{:else if form?.removed}
			<p class="notice ok">Removed {form.removed} page{form.removed === 1 ? '' : 's'} from your watchlist.</p>
		{/if}
		{#if titles.length === 0}
			<p class="notice">You aren't watching any pages on {data.site.name}.</p>
		{:else}
			<form
				method="POST"
				action="?/remove&view=manage"
				use:enhance={() => {
					busy = true;
					return async ({ update }) => {
						await update();
						selected = [];
						busy = false;
					};
				}}
			>
				<div class="toolbar">
					<label><input type="checkbox" checked={allSelected} onchange={toggleAll} /> Select all</label>
					<span class="muted">{titles.length} page{titles.length === 1 ? '' : 's'} (talk pages are included)</span>
					<button class="btn primary" disabled={!selected.length || busy}>
						Remove {selected.length || ''} selected
					</button>
				</div>
				<ul class="list watched">
					{#each titles as t (t.title)}
						<li>
							<label>
								<input type="checkbox" name="title" value={t.title} bind:group={selected} />
							</label>
							<a href={pageUrl(data.wiki, t.title)}>{t.title}</a>
						</li>
					{/each}
				</ul>
			</form>
		{/if}
	{:else}
		{#if data.changes.length === 0}
			<p class="notice">No recent changes to pages on your watchlist.</p>
		{:else}
			<ul class="list">
				{#each data.changes as c (c.revid + c.title)}
					<ChangeRow wiki={data.wiki} change={c} showTitle />
				{/each}
			</ul>
		{/if}
		<p class="pager">
			{#if data.paged}
				<a class="btn" href="/{data.wiki}/watchlist{data.showBots ? '?bots' : ''}">← Newest</a>
			{/if}
			{#if data.next}
				<a
					class="btn"
					href="/{data.wiki}/watchlist?{data.showBots ? 'bots&' : ''}continue={encodeURIComponent(data.next)}"
					>Older changes →</a
				>
			{/if}
		</p>
	{/if}
</div>

<style>
	.wrap {
		max-width: 920px;
		margin: 0 auto;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}
	.actions,
	.pager {
		display: flex;
		gap: 0.5rem;
	}
	.toolbar {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--border);
		font-size: 0.9rem;
	}
	.toolbar button {
		margin-left: auto;
	}
	.watched li {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.45em 0;
	}
</style>
