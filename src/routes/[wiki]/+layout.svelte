<script lang="ts">
	import { onMount } from 'svelte';
	import { navigating, page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import LogoMark from '#lib/components/LogoMark.svelte';
	import NotificationsBell from '#lib/components/NotificationsBell.svelte';
	import IndieBanner from '#lib/components/IndieBanner.svelte';
	import { pageUrl, titleToPath, userUrl } from '#lib/wiki.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	let theme = $state('light');

	onMount(() => {
		theme = document.documentElement.dataset.theme ?? 'light';
	});

	// Remember wikis (and the last article read on each) for the home page.
	$effect(() => {
		const path = page.url.pathname;
		const article = path.startsWith(`/${data.wiki}/wiki/`);
		const title = article
			? decodeURIComponent(path.slice(`/${data.wiki}/wiki/`.length)).replace(/_/g, ' ')
			: undefined;
		try {
			const old: any[] = JSON.parse(localStorage.getItem('ff-recent') ?? '[]');
			const prev = old.find((w) => w.id === data.wiki) ?? {};
			const entry = {
				id: data.wiki,
				name: data.site.name,
				logo: data.site.logo,
				lastTitle: article && title !== data.site.mainpage ? title : prev.lastTitle,
				lastPath: article && title !== data.site.mainpage ? path : prev.lastPath,
				at: Date.now()
			};
			const list = old.filter((w) => w.id !== entry.id);
			localStorage.setItem('ff-recent', JSON.stringify([entry, ...list].slice(0, 12)));
		} catch {}
	});

	// Close the user menu after picking an entry.
	afterNavigate(() => {
		document.querySelectorAll('header details[open]').forEach((d) => d.removeAttribute('open'));
	});

	function toggleTheme() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.dataset.theme = theme;
		localStorage.setItem('ff-theme', theme);
	}
</script>

{#if navigating.to}
	<div class="loading-bar"></div>
{/if}

<header>
	<div class="bar">
		<a class="home" href="/" title="FanFront: all wikis"><LogoMark size={20} title="FanFront" /></a>
		<a class="site" href={pageUrl(data.wiki, data.site.mainpage)}>
			{#if data.site.logo}<img src={data.site.logo} alt="" referrerpolicy="no-referrer" />{/if}
			<span>{data.site.name}</span>
		</a>
		<SearchBox wiki={data.wiki} />
		<nav>
			<a href="/{data.wiki}/f">Discussions</a>
			<a href="/{data.wiki}/recent">Recent changes</a>
			<a href="/{data.wiki}/random" data-sveltekit-preload-data="off">Random</a>
			{#if data.user}
				<NotificationsBell wiki={data.wiki} user={data.user} />
				<details class="menu">
					<summary class="user">{data.user}</summary>
					<div class="menu-list">
						<a href={userUrl(data.wiki, data.user)}>Profile</a>
						<a href="/{data.wiki}/wall/{titleToPath(data.user)}">Message wall</a>
						<a href="/{data.wiki}/contributions/{titleToPath(data.user)}">Contributions</a>
						<a href="/{data.wiki}/watchlist">Watchlist</a>
						<a href="/{data.wiki}/upload">Upload a file</a>
						<a href="/{data.wiki}/special">Special pages</a>
						<a href="/{data.wiki}/login">Account</a>
					</div>
				</details>
			{:else}
				<a href="/{data.wiki}/special">Tools</a>
				<a href="/{data.wiki}/login">Log in</a>
			{/if}
			<button class="theme" onclick={toggleTheme} title="Toggle dark mode" aria-label="Toggle dark mode">
				{theme === 'dark' ? '☀' : '☾'}
			</button>
		</nav>
	</div>
</header>

<div class="content" dir={data.site.dir} lang={data.site.lang}>
	{#if data.indie}
		<div dir="ltr" lang="en"><IndieBanner indie={data.indie} mode={data.indieMode} wiki={data.wiki} /></div>
	{/if}
	{@render children()}
</div>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 40;
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		backdrop-filter: blur(10px);
		border-bottom: 1px solid var(--border);
	}
	.bar {
		max-width: 1320px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.6rem 1.25rem;
	}
	.home {
		display: flex;
		align-items: center;
		text-decoration: none;
	}
	.site {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 600;
		color: var(--text);
		white-space: nowrap;
		min-width: 0;
	}
	.site span {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.site img {
		height: 28px;
		max-width: 110px;
		object-fit: contain;
	}
	nav {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-left: auto;
		font-size: 0.9rem;
		white-space: nowrap;
	}
	nav a {
		color: var(--muted);
	}
	nav a:hover {
		color: var(--text);
	}
	.user {
		color: var(--accent);
		font-weight: 600;
		cursor: pointer;
		list-style: none;
	}
	.user::-webkit-details-marker {
		display: none;
	}
	.menu {
		position: relative;
	}
	.menu-list {
		position: absolute;
		right: 0;
		top: calc(100% + 8px);
		min-width: 180px;
		display: flex;
		flex-direction: column;
		padding: 4px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		box-shadow: 0 10px 30px rgb(0 0 0 / 0.12);
		z-index: 60;
	}
	.menu-list a {
		padding: 0.4em 0.7em;
		border-radius: 6px;
		color: var(--text);
	}
	.menu-list a:hover {
		background: var(--surface-2);
		text-decoration: none;
	}
	.theme {
		background: none;
		border: 1px solid var(--border);
		border-radius: 8px;
		width: 32px;
		height: 32px;
		cursor: pointer;
	}
	.content {
		max-width: 1320px;
		margin: 0 auto;
		padding: 1.5rem 1.25rem 4rem;
	}
	.loading-bar {
		position: fixed;
		top: 0;
		left: 0;
		height: 3px;
		background: var(--accent);
		z-index: 100;
		animation: load 1.2s ease-out forwards;
	}
	@keyframes load {
		from {
			width: 0;
		}
		to {
			width: 85%;
		}
	}
	@media (max-width: 820px) {
		.bar {
			flex-wrap: wrap;
			gap: 0.6rem;
		}
		nav {
			gap: 0.4rem 0.8rem;
			flex-wrap: wrap;
			width: 100%;
			margin-left: 0;
		}
		.site span {
			display: none;
		}
	}
</style>
