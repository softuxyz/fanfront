<script lang="ts">
	import { page } from '$app/state';
	import { formatDate, pageUrl, userUrl } from '#lib/wiki.ts';
	import { withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.uploader ? `Files by ${data.uploader}` : 'Files'} · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">{data.uploader ? `Files uploaded by ${data.uploader}` : 'Files'}</h1>

	<form class="sp-filters" method="get">
		<input class="input" name="user" value={data.uploader} placeholder="Uploaded by…" aria-label="Uploader" />
		<select class="input" name="sort" value={data.sort} aria-label="Sort">
			<option value="timestamp">Newest first</option>
			<option value="name">By name (no uploader filter)</option>
		</select>
		{#if data.sort === 'name'}
			<input class="input" name="from" value={data.from} placeholder="Start at…" aria-label="Start at" />
		{/if}
		<button class="btn">Go</button>
		{#if data.user}<a class="btn" href="/{data.wiki}/upload">Upload a file</a>{/if}
	</form>

	{#if data.files.length}
		<ul class="gallery">
			{#each data.files as f (f.title + f.timestamp)}
				<li>
					<a class="thumb" href={pageUrl(data.wiki, f.title)}>
						{#if f.mime.startsWith('image/')}
							<img src={f.thumb} alt={f.name} loading="lazy" referrerpolicy="no-referrer" />
						{:else}
							<span class="muted type">{f.mime || 'file'}</span>
						{/if}
					</a>
					<a class="name" href={pageUrl(data.wiki, f.title)} title={f.name}>{f.name}</a>
					<span class="muted sp-meta">
						{#if f.user}<a href={userUrl(data.wiki, f.user)}>{f.user}</a> ·{/if}
						{formatDate(f.timestamp)}
					</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">No files found.</p>
	{/if}
	<p class="sp-pager">
		{#if !data.first}<a class="btn" href={withParams(page.url, { continue: undefined })}>« First page</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { continue: data.next })}>More →</a>{/if}
	</p>
</div>

<style>
	.gallery {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: 1rem;
	}
	.gallery li {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}
	.thumb {
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 1;
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.thumb img {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
	}
	.type {
		font-size: 0.8rem;
	}
	.name {
		font-size: 0.88rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
