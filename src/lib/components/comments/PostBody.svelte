<script lang="ts">
	// `html` is built server-side from Fandom's jsonModel (every string escaped)
	// and passed through rewriteHtml, so it is safe to inject.
	let { html }: { html: string } = $props();
</script>

<div class="post-body">{@html html}</div>

<style>
	.post-body {
		overflow-wrap: anywhere;
		line-height: 1.6;
	}
	.post-body :global(p) {
		margin: 0 0 0.5em;
	}
	.post-body :global(p:last-child) {
		margin-bottom: 0;
	}
	.post-body :global(ul),
	.post-body :global(ol) {
		margin: 0.3em 0 0.6em;
		padding-left: 1.4em;
	}
	.post-body :global(li > p) {
		margin: 0;
	}
	.post-body :global(blockquote) {
		margin: 0.4em 0;
		padding-left: 0.8em;
		border-left: 3px solid var(--border);
		color: var(--muted);
	}
	.post-body :global(.c-img img) {
		display: block;
		max-width: min(100%, 420px);
		max-height: 360px;
		width: auto;
		height: auto;
		border-radius: 8px;
		border: 1px solid var(--border);
	}
	.post-body :global(.c-og a) {
		display: flex;
		gap: 0.7em;
		align-items: center;
		max-width: 480px;
		padding: 0.5em;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface-2);
		color: var(--text);
		text-decoration: none;
	}
	.post-body :global(.c-og img) {
		width: 96px;
		height: 54px;
		object-fit: cover;
		border-radius: 4px;
		flex: none;
	}
	.post-body :global(.c-og span) {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: 0.9rem;
	}
	.post-body :global(.c-og small) {
		color: var(--muted);
	}
	.post-body :global(.mention) {
		font-weight: 500;
	}
	.post-body :global(pre) {
		overflow-x: auto;
		background: var(--surface-2);
		padding: 0.5em 0.7em;
		border-radius: 6px;
	}
</style>
