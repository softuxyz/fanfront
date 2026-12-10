<script lang="ts">
	import RichText from './RichText.svelte';
	import OpenGraphCard from './OpenGraphCard.svelte';
	import { imageUrl, type DContent, type RichNode } from './types.ts';

	let { content, wiki }: { content: DContent; wiki: string } = $props();

	// Images / link previews the jsonModel doesn't place inline get shown after the text.
	const placed = $derived.by(() => {
		const img = new Set<number>();
		const og = new Set<number>();
		const walk = (n: RichNode) => {
			if (n.type === 'image') img.add(Number(n.attrs?.id));
			if (n.type === 'openGraph') og.add(Number(n.attrs?.id));
			n.content?.forEach(walk);
		};
		if (content.doc) walk(content.doc);
		return { img, og };
	});
	const rawLines = $derived(content.raw.replace(/&nbsp;/g, ' ').split('\n'));
</script>

<div class="post-body">
	{#if content.doc}
		<RichText nodes={content.doc.content ?? []} {wiki} images={content.images} openGraphs={content.openGraphs} />
	{:else}
		{#each rawLines as line, i (i)}<p>{line || ' '}</p>{/each}
	{/if}
	{#each content.images as img, i (i)}
		{#if !placed.img.has(i)}
			<a class="img" href={img.url} target="_blank" rel="noopener noreferrer">
				<img src={imageUrl(img.url)} alt="" loading="lazy" width={img.width} height={img.height} referrerpolicy="no-referrer" />
			</a>
		{/if}
	{/each}
	{#each content.openGraphs as og, i (i)}
		{#if !placed.og.has(i) && content.doc}<OpenGraphCard {og} {wiki} />{/if}
	{/each}
</div>

<style>
	.post-body {
		overflow-wrap: anywhere;
		line-height: 1.6;
	}
	p {
		margin: 0 0 0.35em;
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
</style>
