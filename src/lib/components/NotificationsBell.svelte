<script lang="ts">
	import { onMount } from 'svelte';
	import { formatDate, wikiOrigin } from '#lib/wiki.ts';

	let { wiki, user }: { wiki: string; user?: string } = $props();

	interface Item {
		id: string;
		text: string;
		title?: string;
		snippet?: string;
		uri?: string;
		actorAvatar?: string;
		when?: string;
		read: boolean;
		community?: string;
	}

	// 'unknown' until the first load; 'fallback' when Fandom's notification
	// service doesn't accept our login and we can only link to Fandom.
	let status = $state<'unknown' | 'ok' | 'fallback'>('unknown');
	let unread = $state(0);
	let items = $state<Item[]>([]);
	let open = $state(false);
	let marking = $state(false);
	let root: HTMLElement | undefined = $state();

	const fandomUrl = $derived(`${wikiOrigin(wiki)}/wiki/Special:Notifications`);

	async function load() {
		if (!user) return;
		try {
			const r = await fetch(`/${wiki}/api/notifications`);
			const d = await r.json();
			if (d.ok) {
				status = 'ok';
				unread = d.unread;
				items = d.items;
			} else {
				status = 'fallback';
			}
		} catch {
			// Keep whatever we showed before.
		}
	}

	onMount(() => {
		load();
		const t = setInterval(() => {
			if (status !== 'fallback' && document.visibilityState === 'visible') load();
		}, 120_000);
		const close = (e: MouseEvent) => {
			if (open && root && !root.contains(e.target as Node)) open = false;
		};
		const esc = (e: KeyboardEvent) => {
			if (e.key === 'Escape') open = false;
		};
		document.addEventListener('click', close);
		document.addEventListener('keydown', esc);
		return () => {
			clearInterval(t);
			document.removeEventListener('click', close);
			document.removeEventListener('keydown', esc);
		};
	});

	async function markAll() {
		marking = true;
		try {
			const r = await fetch(`/${wiki}/api/notifications`, { method: 'POST' });
			if (r.ok) {
				unread = 0;
				items = items.map((n) => ({ ...n, read: true }));
			}
		} finally {
			marking = false;
		}
	}
</script>

{#if user}
	<div class="bell-wrap" bind:this={root}>
		{#if status === 'fallback'}
			<a
				class="bell"
				href={fandomUrl}
				target="_blank"
				rel="noopener noreferrer"
				title="Notifications (opens on Fandom)"
				aria-label="Notifications (opens on Fandom)"
			>
				<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
					><path
						fill="currentColor"
						d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z"
					/></svg
				>
			</a>
		{:else}
			<button
				class="bell"
				onclick={() => {
					open = !open;
					if (open) load();
				}}
				aria-expanded={open}
				aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
				title="Notifications"
			>
				<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
					><path
						fill="currentColor"
						d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z"
					/></svg
				>
				{#if unread > 0}<span class="count">{unread > 99 ? '99+' : unread}</span>{/if}
			</button>
			{#if open}
				<div class="panel" role="dialog" aria-label="Notifications">
					<div class="panel-head">
						<strong>Notifications</strong>
						{#if unread > 0}
							<button class="link" onclick={markAll} disabled={marking}>Mark all as read</button>
						{/if}
					</div>
					{#if status === 'unknown'}
						<p class="muted empty">Loading…</p>
					{:else if items.length === 0}
						<p class="muted empty">No notifications.</p>
					{:else}
						<ul>
							{#each items as n (n.id)}
								<li class:unread={!n.read}>
									<a href={n.uri ?? fandomUrl} target="_blank" rel="noopener noreferrer">
										{#if n.actorAvatar}
											<img src={n.actorAvatar} alt="" referrerpolicy="no-referrer" />
										{:else}
											<span class="dot" aria-hidden="true"></span>
										{/if}
										<span class="body">
											<span class="text">{n.text}{#if n.title}: <b>{n.title}</b>{/if}</span>
											{#if n.snippet}<span class="snippet muted">{n.snippet}</span>{/if}
											<span class="meta muted">
												{#if n.community}{n.community}{/if}
												{#if n.community && n.when}·{/if}
												{#if n.when}<time datetime={n.when}>{formatDate(n.when)}</time>{/if}
											</span>
										</span>
									</a>
								</li>
							{/each}
						</ul>
					{/if}
					<a class="all" href={fandomUrl} target="_blank" rel="noopener noreferrer">See all on Fandom ↗</a>
				</div>
			{/if}
		{/if}
	</div>
{/if}

<style>
	.bell-wrap {
		position: relative;
		display: inline-flex;
	}
	.bell {
		position: relative;
		display: inline-grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 8px;
		border: 1px solid var(--border);
		background: none;
		color: var(--muted);
		cursor: pointer;
		padding: 0;
	}
	.bell:hover {
		color: var(--text);
		background: var(--surface-2);
		text-decoration: none;
	}
	.count {
		position: absolute;
		top: -6px;
		right: -6px;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		border-radius: 999px;
		background: var(--accent);
		color: var(--surface);
		font-size: 0.68rem;
		font-weight: 700;
		line-height: 18px;
		text-align: center;
	}
	.panel {
		position: absolute;
		right: 0;
		top: calc(100% + 8px);
		width: min(380px, 92vw);
		max-height: 70vh;
		display: flex;
		flex-direction: column;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.12);
		z-index: 60;
		white-space: normal;
	}
	.panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.6rem 0.8rem;
		border-bottom: 1px solid var(--border);
		color: var(--text);
	}
	.link {
		background: none;
		border: none;
		color: var(--link);
		cursor: pointer;
		font-size: 0.82rem;
		padding: 0;
	}
	.empty {
		padding: 1rem;
		margin: 0;
		text-align: center;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 4px;
		overflow-y: auto;
	}
	li a {
		display: flex;
		gap: 0.6rem;
		padding: 0.5rem;
		border-radius: 6px;
		color: var(--text);
	}
	li a:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	li.unread a {
		background: var(--accent-soft);
	}
	img,
	.dot {
		width: 30px;
		height: 30px;
		flex: none;
		border-radius: 50%;
		object-fit: cover;
		background: var(--surface-2);
	}
	.body {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: 0.85rem;
	}
	.snippet {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.meta {
		font-size: 0.75rem;
		display: flex;
		gap: 0.3rem;
	}
	.all {
		padding: 0.55rem;
		text-align: center;
		font-size: 0.82rem;
		border-top: 1px solid var(--border);
	}
</style>
