<script lang="ts">
	import { postHref } from './links.ts';
	import type { DOpenGraph } from './types.ts';

	let { og, wiki }: { og: DOpenGraph; wiki: string } = $props();
	const link = $derived(postHref(og.url, wiki));
	const host = $derived.by(() => {
		try {
			return new URL(og.url).hostname.replace(/^www\./, '');
		} catch {
			return '';
		}
	});
</script>

{#if link}
	<a
		class="og"
		href={link.href}
		target={link.external ? '_blank' : undefined}
		rel={link.external ? 'nofollow noopener noreferrer' : undefined}
	>
		{#if og.image}<img src={og.image} alt="" loading="lazy" referrerpolicy="no-referrer" />{/if}
		<span class="txt">
			<span class="host muted">{og.siteName || host}</span>
			{#if og.title}<strong>{og.title.replace(/ \| Fandom$/, '')}</strong>{/if}
			{#if og.description}<span class="desc muted">{og.description}</span>{/if}
		</span>
	</a>
{/if}

<style>
	.og {
		display: flex;
		gap: 0.8em;
		align-items: stretch;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-2);
		color: var(--text);
		margin: 0.5em 0;
		overflow: hidden;
		max-width: 560px;
		text-decoration: none;
	}
	.og:hover {
		border-color: var(--accent);
		text-decoration: none;
	}
	img {
		width: 110px;
		object-fit: cover;
		flex-shrink: 0;
	}
	.txt {
		display: flex;
		flex-direction: column;
		gap: 0.15em;
		padding: 0.6em 0.8em 0.6em 0;
		min-width: 0;
		font-size: 0.88rem;
	}
	.og:not(:has(img)) .txt {
		padding-left: 0.8em;
	}
	.host {
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}
	.desc {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>
