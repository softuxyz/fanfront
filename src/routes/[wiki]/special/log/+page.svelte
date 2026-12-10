<script lang="ts">
	import { page } from '$app/state';
	import { formatDate, pageUrl, userUrl } from '#lib/wiki.ts';
	import { withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const types = $derived(
		data.type && !(data.type in data.types) ? { ...data.types, [data.type]: data.type } : data.types
	);
</script>

<svelte:head>
	<title>{data.types[data.type] ?? 'Logs'} · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">{data.type ? (data.types[data.type] ?? `${data.type} log`) : 'Logs'}</h1>

	<form class="sp-filters" method="get">
		<select class="input" name="type" value={data.type} aria-label="Log type">
			{#each Object.entries(types) as [k, label] (k)}<option value={k}>{label}</option>{/each}
		</select>
		<input class="input" name="user" value={data.performer} placeholder="Performer" aria-label="Performer" />
		<input class="input" name="page" value={data.pageTitle} placeholder="Target page or user" aria-label="Target" />
		<button class="btn">Go</button>
	</form>

	{#if data.entries.length}
		<ul class="list">
			{#each data.entries as e (e.id)}
				<li class="entry">
					<div>
						{#if e.user}<a href={userUrl(data.wiki, e.user)}>{e.user}</a>{:else}<span class="muted">(hidden)</span>{/if}
						{e.summary}
						{#if e.title}<a href={pageUrl(data.wiki, e.title)}>{e.title}</a>{/if}
						{#if e.target}→ <a href={pageUrl(data.wiki, e.target)}>{e.target}</a>{/if}
					</div>
					{#if e.comment}<div class="muted comment">{e.comment}</div>{/if}
					<div class="muted sp-meta">
						<time datetime={e.timestamp}>{formatDate(e.timestamp)}</time> ·
						<a href={withParams(page.url, { type: e.type, continue: undefined })}>{data.types[e.type] ?? e.type}</a>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">No log entries match.</p>
	{/if}
	<p class="sp-pager">
		{#if !data.first}<a class="btn" href={withParams(page.url, { continue: undefined })}>« Newest</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { continue: data.next })}>Older →</a>{/if}
	</p>
</div>

<style>
	.entry {
		font-size: 0.93rem;
	}
	.comment {
		font-style: italic;
		font-size: 0.88rem;
		overflow-wrap: anywhere;
	}
</style>
