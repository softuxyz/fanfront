<script lang="ts">
	import DiffTable from '#lib/components/DiffTable.svelte';
	import { editUrl, formatDate, historyUrl, pageUrl } from '#lib/wiki.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Diff: {data.title} · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<p class="muted crumb">
		Changes to <a href={pageUrl(data.wiki, data.title)}>{data.title}</a> ·
		<a href={historyUrl(data.wiki, data.title)}>history</a>
	</p>
	<div class="meta">
		<div>
			<strong>{data.user}</strong>
			<span class="muted">· {formatDate(data.timestamp)}</span>
			{#if data.comment}<p class="comment">{data.comment}</p>{/if}
		</div>
		<div class="btns">
			{#if data.created === undefined}
				<a class="btn" href="/{data.wiki}/undo?rev={data.revid}{data.from ? `&after=${data.from}` : ''}">Undo</a>
			{/if}
			<a class="btn" href="{editUrl(data.wiki, data.title)}?oldid={data.revid}">Restore this version</a>
		</div>
	</div>

	{#if data.created !== undefined}
		<p class="notice">This revision created the page.</p>
		<pre class="created">{data.created}</pre>
	{:else if data.body}
		<DiffTable body={data.body} />
	{:else}
		<p class="notice">No difference.</p>
	{/if}
</div>

<style>
	.wrap {
		max-width: 1200px;
		margin: 0 auto;
	}
	.crumb {
		font-size: 0.9rem;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
		padding: 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		margin-bottom: 1rem;
	}
	.btns {
		display: flex;
		gap: 0.4rem;
	}
	.comment {
		margin: 0.3rem 0 0;
		font-style: italic;
		color: var(--muted);
	}
	.created {
		white-space: pre-wrap;
		font-family: var(--mono);
		font-size: 0.82rem;
		background: var(--add);
		padding: 1rem;
		border-radius: var(--radius);
	}
</style>
