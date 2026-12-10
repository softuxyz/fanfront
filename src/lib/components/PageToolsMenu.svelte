<script lang="ts">
	// "More ▾" dropdown in the article header.
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { pageUrl, titleToPath, wikiOrigin } from '#lib/wiki.ts';

	let { wiki, title, ns, user }: { wiki: string; title: string; ns: number; user?: string } = $props();

	let menu: HTMLDetailsElement | undefined = $state();
	let open = $state(false);
	let rights: string[] | undefined = $state();
	let purging = $state(false);
	let purgeError = $state('');

	const path = $derived(titleToPath(title));
	// The other half of the subject/talk pair, using the wiki's namespace names from the layout data.
	const talk = $derived.by(() => {
		const names = (page.data as { site?: { namespaces?: Record<number, string> } }).site?.namespaces;
		if (ns < 0 || !names) return undefined;
		const other = ns % 2 === 1 ? ns - 1 : ns + 1;
		if (names[other] === undefined) return undefined;
		const text = ns === 0 ? title : title.slice(title.indexOf(':') + 1);
		return {
			label: ns % 2 === 1 ? 'Subject page' : 'Talk page',
			href: pageUrl(wiki, names[other] ? `${names[other]}:${text}` : text)
		};
	});
	const can = (r: string) => rights === undefined || rights.includes(r);

	function onToggle() {
		open = !!menu?.open;
		if (open && user && rights === undefined) {
			fetch(`/${wiki}/api/tools/rights`)
				.then((r) => r.json())
				.then((d) => {
					if (Array.isArray(d.rights) && !d.error) rights = d.rights;
				})
				.catch(() => {});
		}
	}

	function close() {
		if (menu) menu.open = false;
	}

	function onWindowClick(e: MouseEvent) {
		if (open && menu && !menu.contains(e.target as Node)) close();
	}
	function onKey(e: KeyboardEvent) {
		if (open && e.key === 'Escape') close();
	}
</script>

<svelte:window onclick={onWindowClick} onkeydown={onKey} />

<details class="tools" bind:this={menu} ontoggle={onToggle}>
	<summary class="btn">More ▾</summary>
	<div class="menu-list" role="menu">
		<a role="menuitem" href="/{wiki}/links/{path}" onclick={close}>What links here</a>
		<a role="menuitem" href="/{wiki}/info/{path}" onclick={close}>Page information</a>
		{#if talk}
			<a role="menuitem" href={talk.href} onclick={close}>{talk.label}</a>
		{/if}
		<form
			method="post"
			action="/{wiki}/purge/{path}"
			use:enhance={() => {
				purging = true;
				purgeError = '';
				return async ({ update, result }) => {
					purging = false;
					if (result.type === 'failure') {
						purgeError = String(result.data?.error ?? 'Purge failed');
						return;
					}
					close();
					await update();
				};
			}}
		>
			<button role="menuitem" disabled={purging}>{purging ? 'Refreshing…' : 'Purge (re-render)'}</button>
		</form>
		{#if purgeError}<p class="err">{purgeError}</p>{/if}
		{#if user}
			<hr />
			{#if ns >= 0 && can('move')}
				<a role="menuitem" href="/{wiki}/move/{path}" onclick={close}>Move / rename</a>
			{/if}
			{#if can('delete')}
				<a role="menuitem" href="/{wiki}/delete/{path}" onclick={close}>Delete</a>
			{/if}
			{#if can('protect')}
				<a role="menuitem" href="/{wiki}/protect/{path}" onclick={close}>Protect</a>
			{/if}
			<a role="menuitem" href="/{wiki}/undo?title={encodeURIComponent(title)}" onclick={close}>Undo last edit</a>
			{#if ns === 6}
				<a role="menuitem" href="/{wiki}/upload?target={encodeURIComponent(title.slice(title.indexOf(':') + 1))}&reupload=1" onclick={close}>Upload a new version</a>
			{/if}
		{:else}
			<a role="menuitem" href="/{wiki}/edit/{path}" onclick={close}>View source</a>
		{/if}
		<hr />
		<a role="menuitem" href="{wikiOrigin(wiki)}/wiki/{path}" target="_blank" rel="noopener noreferrer">Open on Fandom ↗</a>
	</div>
</details>

<style>
	.tools {
		position: relative;
	}
	summary {
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.menu-list {
		position: absolute;
		right: 0;
		top: calc(100% + 6px);
		min-width: 210px;
		display: flex;
		flex-direction: column;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.12);
		z-index: 30;
		font-size: 0.9rem;
	}
	.menu-list a,
	.menu-list button {
		display: block;
		width: 100%;
		text-align: left;
		padding: 0.4em 0.7em;
		border-radius: 6px;
		color: var(--text);
		background: none;
		border: none;
		cursor: pointer;
		white-space: nowrap;
	}
	.menu-list a:hover,
	.menu-list button:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	.menu-list button:disabled {
		color: var(--muted);
		cursor: default;
	}
	form {
		margin: 0;
	}
.err {
		margin: 0;
		padding: 0.3em 0.7em;
		font-size: 0.8rem;
		color: var(--link-new);
		max-width: 240px;
		white-space: normal;
	}
	hr {
		border: none;
		border-top: 1px solid var(--border);
		margin: 4px 0;
	}
</style>
