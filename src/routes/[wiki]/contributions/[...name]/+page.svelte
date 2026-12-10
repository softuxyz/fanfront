<script lang="ts">
	import { goto } from '$app/navigation';
	import ChangeRow from '#lib/components/ChangeRow.svelte';
	import { pageUrl, titleToPath } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const namespaces = $derived(
		Object.entries(data.site.namespaces)
			.map(([id, name]) => ({ id: Number(id), name: Number(id) === 0 ? '(Main)' : name }))
			.filter((n) => n.id >= 0)
			.sort((a, b) => a.id - b.id)
	);
	const base = $derived(`/${data.wiki}/contributions/${titleToPath(data.name)}`);

	function query(extra: Record<string, string> = {}) {
		const q = new URLSearchParams(extra);
		if (data.namespace !== undefined) q.set('namespace', String(data.namespace));
		const s = q.toString();
		return s ? `?${s}` : '';
	}

	function pickNamespace(e: Event) {
		const v = (e.currentTarget as HTMLSelectElement).value;
		goto(v === '' ? base : `${base}?namespace=${v}`);
	}
</script>

<svelte:head>
	<title>Contributions of {data.name} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">Contributions of</p>
	<div class="head">
		<h1 class="page-title"><a href={pageUrl(data.wiki, `User:${data.name}`)}>{data.name}</a></h1>
		<label class="filter">
			<span class="muted">Namespace</span>
			<select class="input" value={data.namespace === undefined ? '' : String(data.namespace)} onchange={pickNamespace}>
				<option value="">All</option>
				{#each namespaces as n (n.id)}
					<option value={String(n.id)}>{n.name}</option>
				{/each}
			</select>
		</label>
	</div>
	<nav class="links">
		<a href={pageUrl(data.wiki, `User:${data.name}`)}>User page</a>
		<a href={pageUrl(data.wiki, `User talk:${data.name}`)}>Talk</a>
		<a href="/{data.wiki}/wall/{titleToPath(data.name)}">Message wall</a>
		<a href="/{data.wiki}/blog/{titleToPath(data.name)}">Blog</a>
	</nav>

	{#if data.changes.length === 0}
		<p class="notice">No edits found{data.namespace !== undefined ? ' in this namespace' : ''}.</p>
	{:else}
		<ul class="list">
			{#each data.changes as c (c.revid)}
				<ChangeRow wiki={data.wiki} change={c} showTitle />
			{/each}
		</ul>
	{/if}
	<p class="pager">
		{#if data.paged}
			<a class="btn" href="{base}{query()}">← Newest</a>
		{/if}
		{#if data.next}
			<a class="btn" href="{base}{query({ continue: data.next })}">Older edits →</a>
		{/if}
	</p>
</div>

<style>
	.wrap {
		max-width: 920px;
		margin: 0 auto;
	}
	.crumb {
		margin: 0;
		font-size: 0.85rem;
	}
	h1 a {
		color: inherit;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.filter {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.9rem;
	}
	.filter select {
		width: auto;
	}
	.pager {
		display: flex;
		gap: 0.5rem;
	}
	.links {
		display: flex;
		gap: 1rem;
		font-size: 0.9rem;
		margin: 0.25rem 0 1rem;
	}
</style>
