<script lang="ts">
	import type { UpdateInfo } from '#lib/server/updates.ts';

	let { update }: { update: UpdateInfo } = $props();

	// Dismissing hides this update only; the banner returns when there's a newer one.
	let dismissed = $state(true);
	$effect(() => {
		try {
			dismissed = localStorage.getItem('ff-update-dismissed') === update.latest;
		} catch {
			dismissed = false;
		}
	});
	function dismiss() {
		dismissed = true;
		try {
			localStorage.setItem('ff-update-dismissed', update.latest);
		} catch {}
	}

	const since = $derived(
		update.latestDate
			? new Date(update.latestDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
			: undefined
	);
</script>

{#if !dismissed}
	<aside class="update" role="status">
		<span class="dot" aria-hidden="true"></span>
		<p>
			<strong>This FanFront instance is out of date</strong>: {update.behind}
			{update.behind === 1 ? 'update' : 'updates'} behind{since ? `, newest from ${since}` : ''}. If you run it,
			pull the latest version and rebuild.
		</p>
		<a href={update.guideUrl} rel="noopener">How to update</a>
		<a href={update.compareUrl} rel="noopener">What's new</a>
		<button onclick={dismiss} aria-label="Hide until the next update" title="Hide until the next update">×</button>
	</aside>
{/if}

<style>
	.update {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 1rem;
		padding: 0.5rem 1.25rem;
		background: var(--accent-soft);
		border-bottom: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
		font-size: 0.85rem;
		position: relative;
		z-index: 50;
	}
	p {
		margin: 0;
		flex: 1 1 20rem;
	}
	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
		flex: none;
	}
	a {
		font-weight: 600;
		color: var(--accent);
	}
	button {
		background: none;
		border: 0;
		font-size: 1.2rem;
		line-height: 1;
		color: var(--muted);
		cursor: pointer;
		padding: 0 0.2rem;
	}
	button:hover {
		color: var(--text);
	}
</style>
