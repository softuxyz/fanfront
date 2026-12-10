<script lang="ts">
	import { formatDate, pageUrl } from '#lib/wiki.ts';

	interface Change {
		title: string;
		type: string;
		user: string;
		comment: string;
		timestamp: string;
		revid: number;
		old_revid: number;
		delta?: number;
		minor: boolean;
		bot: boolean;
	}

	let { wiki, change: c, showTitle = false }: { wiki: string; change: Change; showTitle?: boolean } =
		$props();
</script>

<li class="row">
	<div class="main">
		{#if showTitle}
			<a class="title" href={pageUrl(wiki, c.title)}>{c.title}</a>
		{/if}
		<span class="flags">
			{#if c.type === 'new'}<abbr class="flag new" title="New page">N</abbr>{/if}
			{#if c.minor}<abbr class="flag" title="Minor edit">m</abbr>{/if}
			{#if c.bot}<abbr class="flag" title="Bot edit">b</abbr>{/if}
		</span>
		{#if c.delta !== undefined}
			<span class="delta" class:pos={c.delta > 0} class:neg={c.delta < 0}>
				{c.delta > 0 ? '+' : ''}{c.delta.toLocaleString()}
			</span>
		{/if}
		{#if c.comment}<span class="comment">{c.comment}</span>{/if}
	</div>
	<div class="meta muted">
		<span>{c.user}</span>
		<span>·</span>
		<time datetime={c.timestamp}>{formatDate(c.timestamp)}</time>
		<span>·</span>
		<a href="/{wiki}/diff?to={c.revid}{c.old_revid ? `&from=${c.old_revid}` : ''}">diff</a>
		{#if c.old_revid}<span>·</span><a href="/{wiki}/undo?rev={c.revid}">undo</a>{/if}
	</div>
</li>

<style>
	.row {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.main {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
	}
	.title {
		font-weight: 600;
	}
	.flags {
		display: inline-flex;
		gap: 3px;
	}
	.flag {
		font-size: 0.7rem;
		font-weight: 700;
		padding: 0 0.35em;
		border-radius: 4px;
		background: var(--surface-2);
		color: var(--muted);
		text-decoration: none;
	}
	.flag.new {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.delta {
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.delta.pos {
		color: #2e8b57;
	}
	.delta.neg {
		color: var(--link-new);
	}
	.comment {
		font-size: 0.9rem;
		font-style: italic;
		color: var(--muted);
	}
	.meta {
		display: flex;
		gap: 0.4rem;
		font-size: 0.8rem;
	}
</style>
