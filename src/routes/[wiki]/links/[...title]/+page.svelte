<script lang="ts">
	import { goto } from '$app/navigation';
	import { pageUrl, titleToPath } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const base = $derived(`/${data.wiki}/links/${titleToPath(data.title)}`);
	const tabs = $derived(
		[
			['links', 'Links'],
			['redirects', 'Redirects'],
			['transclusions', 'Transclusions'],
			...(data.ns === 6 ? [['files', 'File usage']] : [])
		] as [string, string][]
	);
	const namespaces = $derived(
		Object.entries(data.site.namespaces)
			.map(([id, name]) => [Number(id), name || '(Main)'] as const)
			.filter(([id]) => id >= 0)
	);

	function href(params: Record<string, string | undefined>) {
		const q = new URLSearchParams();
		const all = { show: data.kind, namespace: data.namespace, ...params };
		for (const [k, v] of Object.entries(all)) if (v) q.set(k, v);
		const s = q.toString();
		return s ? `${base}?${s}` : base;
	}
</script>

<svelte:head>
	<title>What links here: {data.title} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">What links here</p>
	<h1 class="page-title"><a href={pageUrl(data.wiki, data.title)}>{data.title}</a></h1>

	<div class="bar">
		<nav class="tabs">
			{#each tabs as [k, label] (k)}
				<a href={href({ show: k, continue: undefined })} class:on={data.kind === k}>{label}</a>
			{/each}
		</nav>
		<select
			class="input ns"
			value={data.namespace}
			onchange={(e) => goto(href({ namespace: e.currentTarget.value }))}
			aria-label="Namespace"
		>
			<option value="">All namespaces</option>
			{#each namespaces as [id, name] (id)}
				<option value={String(id)}>{name}</option>
			{/each}
		</select>
	</div>

	{#if data.items.length === 0}
		<p class="muted">{data.first ? 'Nothing found.' : 'No more results.'}</p>
	{:else}
		<ul class="list">
			{#each data.items as it (it.title)}
				<li>
					<a href={pageUrl(data.wiki, it.title)}>{it.title}</a>
					{#if it.redirect}<span class="tag">redirect</span>{/if}
					{#if it.via?.length}
						<ul class="via">
							{#each it.via as v (v.title)}
								<li><a href={pageUrl(data.wiki, v.title)}>{v.title}</a></li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	<p class="pager">
		{#if !data.first}<a class="btn" href={href({})}>« First page</a>{/if}
		{#if data.next}<a class="btn" href={href({ continue: data.next })}>Next 100 →</a>{/if}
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
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin: 1rem 0;
	}
	.tabs {
		display: flex;
		gap: 0.25rem;
		font-size: 0.88rem;
	}
	.tabs a {
		padding: 0.3em 0.85em;
		border-radius: 999px;
		color: var(--muted);
	}
	.tabs a.on {
		background: var(--surface-2);
		color: var(--text);
		font-weight: 600;
	}
	.ns {
		width: auto;
	}
	.tag {
		margin-left: 0.4em;
		font-size: 0.72rem;
		padding: 0 0.45em;
		border-radius: 4px;
		background: var(--surface-2);
		color: var(--muted);
	}
	.via {
		margin: 0.3rem 0 0;
		padding-left: 1.4em;
		font-size: 0.9rem;
	}
	.pager {
		display: flex;
		gap: 0.5rem;
		margin-top: 1rem;
	}
</style>
