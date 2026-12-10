<script lang="ts">
	import { discussionsAction } from './api.ts';

	let {
		wiki,
		postId,
		count,
		upvoted,
		user
	}: { wiki: string; postId: string; count: number; upvoted: boolean; user?: string } = $props();

	// svelte-ignore state_referenced_locally
	let n = $state(count);
	// svelte-ignore state_referenced_locally
	let on = $state(upvoted);
	let busy = $state(false);
	let err = $state('');

	async function toggle() {
		if (busy) return;
		busy = true;
		err = '';
		const next = !on;
		on = next;
		n += next ? 1 : -1;
		try {
			await discussionsAction(wiki, { action: 'upvote', postId, up: next });
		} catch (e) {
			on = !next;
			n += next ? -1 : 1;
			err = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

{#if user}
	<button
		class="up"
		class:on
		onclick={toggle}
		disabled={busy}
		aria-pressed={on}
		title={err || (on ? 'Remove upvote' : 'Upvote')}
	>
		<span aria-hidden="true">▲</span>
		{n}
	</button>
	{#if err}<span class="err" role="alert">{err}</span>{/if}
{:else}
	<a class="up" href="/{wiki}/login" title="Log in to upvote"><span aria-hidden="true">▲</span> {n}</a>
{/if}

<style>
	.up {
		display: inline-flex;
		align-items: center;
		gap: 0.35em;
		padding: 0.2em 0.65em;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
		font-size: 0.82rem;
		font-weight: 600;
		cursor: pointer;
		text-decoration: none;
	}
	.up:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	.up.on {
		color: var(--accent);
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.err {
		font-size: 0.78rem;
		color: var(--link-new);
		margin-left: 0.4em;
	}
</style>
