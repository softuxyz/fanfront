<script lang="ts">
	import Self from './RichText.svelte';
	import OpenGraphCard from './OpenGraphCard.svelte';
	import { postHref } from './links.ts';
	import { imageUrl, type DImage, type DOpenGraph, type RichMark, type RichNode } from './types.ts';
	import { userUrl } from '#lib/wiki.ts';

	let {
		nodes,
		wiki,
		images,
		openGraphs
	}: { nodes: RichNode[]; wiki: string; images: DImage[]; openGraphs: DOpenGraph[] } = $props();

	const KNOWN = new Set(['strong', 'em', 'link', 'mention']);
</script>

{#snippet marked(text: string, marks: RichMark[])}
	{#if marks.length === 0}{text}{:else}
		{@const [m, ...rest] = marks}
		{#if m.type === 'strong'}<strong>{@render marked(text, rest)}</strong>
		{:else if m.type === 'em'}<em>{@render marked(text, rest)}</em>
		{:else if m.type === 'mention' && m.attrs?.userName}<a class="mention" href={userUrl(wiki, String(m.attrs.userName))}
				>{@render marked(text, rest)}</a
			>
		{:else if m.type === 'link'}
			{@const l = postHref(m.attrs?.href, wiki)}
			{#if l && l.external}<a href={l.href} rel="nofollow noopener noreferrer" target="_blank"
					>{@render marked(text, rest)}</a
				>{:else if l}<a href={l.href}>{@render marked(text, rest)}</a>{:else}{@render marked(text, rest)}{/if}
		{:else}{@render marked(text, rest)}{/if}
	{/if}
{/snippet}

{#each nodes as n, i (i)}
	{#if n.type === 'text'}
		{@render marked(n.text ?? '', (n.marks ?? []).filter((m) => KNOWN.has(m.type)))}
	{:else if n.type === 'paragraph'}
		<p>{#if n.content?.length}<Self nodes={n.content} {wiki} {images} {openGraphs} />{:else}<br />{/if}</p>
	{:else if n.type === 'bulletList'}
		<ul><Self nodes={n.content ?? []} {wiki} {images} {openGraphs} /></ul>
	{:else if n.type === 'orderedList'}
		<ol><Self nodes={n.content ?? []} {wiki} {images} {openGraphs} /></ol>
	{:else if n.type === 'listItem'}
		<li><Self nodes={n.content ?? []} {wiki} {images} {openGraphs} /></li>
	{:else if n.type === 'code_block'}
		<pre><code>{(n.content ?? []).map((c) => c.text ?? '').join('')}</code></pre>
	{:else if n.type === 'hard_break'}
		<br />
	{:else if n.type === 'image'}
		{@const img = images[Number(n.attrs?.id)]}
		{#if img}
			<a class="img" href={img.url} target="_blank" rel="noopener noreferrer">
				<img
					src={imageUrl(img.url)}
					alt=""
					loading="lazy"
					width={img.width}
					height={img.height}
					referrerpolicy="no-referrer"
				/>
			</a>
		{/if}
	{:else if n.type === 'openGraph'}
		{@const og = openGraphs[Number(n.attrs?.id)]}
		{#if og}<OpenGraphCard {og} {wiki} />{:else if n.attrs?.url}
			{@const l = postHref(n.attrs.url, wiki)}
			{#if l}<p><a href={l.href} rel={l.external ? 'nofollow noopener noreferrer' : undefined}>{n.attrs.url}</a></p>{/if}
		{/if}
	{:else if n.content}
		<Self nodes={n.content} {wiki} {images} {openGraphs} />
	{/if}
{/each}

<style>
	p {
		margin: 0 0 0.35em;
	}
	ul,
	ol {
		margin: 0.3em 0 0.6em;
		padding-left: 1.5em;
	}
	li :global(p) {
		margin: 0;
	}
	pre {
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 0.7em 0.9em;
		overflow-x: auto;
		white-space: pre-wrap;
		font-family: var(--mono);
		font-size: 0.85rem;
	}
	.img {
		display: block;
		margin: 0.5em 0;
	}
	.img img {
		max-width: 100%;
		max-height: 520px;
		width: auto;
		height: auto;
		border-radius: 8px;
		display: block;
	}
	.mention {
		background: var(--accent-soft);
		border-radius: 4px;
		padding: 0 3px;
	}
</style>
