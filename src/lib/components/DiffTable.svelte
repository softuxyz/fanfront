<script lang="ts">
	let { body }: { body: string } = $props();
</script>

<div class="diff-wrap">
	<table class="diff">
		<colgroup>
			<col class="marker" /><col class="side" /><col class="marker" /><col class="side" />
		</colgroup>
		<tbody>{@html body}</tbody>
	</table>
</div>

<style>
	.diff-wrap {
		overflow-x: auto;
	}
	.diff {
		width: 100%;
		border-collapse: separate;
		border-spacing: 4px 2px;
		table-layout: fixed;
		font-family: var(--mono);
		font-size: 0.8rem;
	}
	.diff col.marker {
		width: 1.5em;
	}
	.diff col.side {
		width: 50%;
	}
	.diff :global(td) {
		vertical-align: top;
		white-space: pre-wrap;
		word-break: break-word;
		padding: 0.25em 0.5em;
		border-radius: 4px;
	}
	.diff :global(.diff-lineno) {
		font-family: var(--font);
		font-weight: 600;
		color: var(--muted);
		padding-top: 1em;
	}
	.diff :global(.diff-marker) {
		text-align: right;
		color: var(--muted);
	}
	.diff :global(.diff-marker::before) {
		content: attr(data-marker);
	}
	.diff :global(.diff-addedline) {
		background: var(--add);
	}
	.diff :global(.diff-deletedline) {
		background: var(--del);
	}
	.diff :global(.diff-context) {
		background: var(--surface-2);
		color: var(--muted);
	}
	.diff :global(ins.diffchange) {
		background: var(--add-strong);
		text-decoration: none;
		border-radius: 3px;
	}
	.diff :global(del.diffchange) {
		background: var(--del-strong);
		text-decoration: none;
		border-radius: 3px;
	}
	.diff :global(.mw-diff-movedpara-left),
	.diff :global(.mw-diff-movedpara-right) {
		display: none;
	}
</style>
