<script lang="ts">
	let { wiki, title, user }: { wiki: string; title: string; user?: string } = $props();

	let watched = $state<boolean | undefined>(undefined);
	let busy = $state(false);
	let err = $state('');

	$effect(() => {
		if (!user) return;
		const t = title;
		const w = wiki;
		watched = undefined;
		err = '';
		const ctrl = new AbortController();
		fetch(`/${w}/api/watch?title=${encodeURIComponent(t)}`, { signal: ctrl.signal })
			.then((r) => r.json())
			.then((d) => {
				if (d.error) err = d.error;
				else watched = !!d.watched;
			})
			.catch(() => {});
		return () => ctrl.abort();
	});

	async function toggle() {
		if (busy || watched === undefined) return;
		busy = true;
		err = '';
		const want = !watched;
		watched = want;
		try {
			const r = await fetch(`/${wiki}/api/watch`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title, watch: want })
			});
			const d = await r.json();
			if (!r.ok || d.error) throw new Error(d.error ?? `HTTP ${r.status}`);
			watched = !!d.watched;
		} catch (e) {
			watched = !want;
			err = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

{#if user}
	<button
		class="btn watch"
		class:on={watched}
		onclick={toggle}
		disabled={busy || watched === undefined}
		aria-pressed={watched ?? false}
		title={err ? `Couldn't update watchlist: ${err}` : watched ? 'Remove from your watchlist' : 'Add to your watchlist'}
	>
		<span class="star" aria-hidden="true">{watched ? '★' : '☆'}</span>
		{watched ? 'Watching' : 'Watch'}
	</button>
{/if}

<style>
	.star {
		font-size: 1.05em;
		line-height: 1;
	}
	.watch.on .star {
		color: var(--accent);
	}
</style>
