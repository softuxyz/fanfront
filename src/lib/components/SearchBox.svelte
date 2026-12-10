<script lang="ts">
	import { goto } from '$app/navigation';
	import { pageUrl } from '#lib/wiki.ts';

	let { wiki, initial = '' }: { wiki: string; initial?: string } = $props();

	// svelte-ignore state_referenced_locally
	let q = $state(initial);
	let suggestions: string[] = $state([]);
	let active = $state(-1);
	let open = $state(false);
	let timer: ReturnType<typeof setTimeout>;
	let controller: AbortController | undefined;

	function onInput() {
		clearTimeout(timer);
		active = -1;
		const query = q.trim();
		if (!query) {
			suggestions = [];
			return;
		}
		timer = setTimeout(async () => {
			controller?.abort();
			controller = new AbortController();
			try {
				const res = await fetch(`/${wiki}/api/suggest?q=${encodeURIComponent(query)}`, {
					signal: controller.signal
				});
				suggestions = await res.json();
				open = true;
			} catch {}
		}, 150);
	}

	function onKey(e: KeyboardEvent) {
		if (!open || !suggestions.length) return;
		if (e.key === 'ArrowDown') {
			active = (active + 1) % suggestions.length;
			e.preventDefault();
		} else if (e.key === 'ArrowUp') {
			active = (active - 1 + suggestions.length) % suggestions.length;
			e.preventDefault();
		} else if (e.key === 'Escape') {
			open = false;
		}
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		open = false;
		if (active >= 0) {
			goto(pageUrl(wiki, suggestions[active]));
			q = '';
		} else if (q.trim()) {
			goto(`/${wiki}/search?q=${encodeURIComponent(q.trim())}`);
		}
	}
</script>

<form class="search" action="/{wiki}/search" method="get" onsubmit={submit}>
	<input
		class="input"
		name="q"
		type="search"
		placeholder="Search this wiki…"
		autocomplete="off"
		bind:value={q}
		oninput={onInput}
		onkeydown={onKey}
		onfocus={() => (open = true)}
		onblur={() => setTimeout(() => (open = false), 150)}
	/>
	{#if open && suggestions.length}
		<ul class="suggest">
			{#each suggestions as s, i (s)}
				<li>
					<a
						href={pageUrl(wiki, s)}
						class:active={i === active}
						onclick={() => {
							open = false;
							q = '';
						}}>{s}</a
					>
				</li>
			{/each}
		</ul>
	{/if}
</form>

<style>
	.search {
		position: relative;
		flex: 1;
		max-width: 420px;
	}
	.input {
		padding: 0.45em 0.8em;
		font-size: 0.92rem;
	}
	.suggest {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		right: 0;
		list-style: none;
		margin: 0;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.12);
		z-index: 50;
	}
	.suggest a {
		display: block;
		padding: 0.4em 0.7em;
		border-radius: 6px;
		color: var(--text);
		font-size: 0.92rem;
	}
	.suggest a:hover,
	.suggest a.active {
		background: var(--surface-2);
		text-decoration: none;
	}
</style>
