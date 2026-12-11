<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import LogoMark from '#lib/components/LogoMark.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	interface Recent {
		id: string;
		name: string;
		logo?: string;
		lastTitle?: string;
		lastPath?: string;
		at?: number;
	}

	const languages: [string, string][] = [
		['', 'All languages'],
		['en', 'English'],
		['es', 'Español'],
		['de', 'Deutsch'],
		['fr', 'Français'],
		['pt-br', 'Português'],
		['ru', 'Русский'],
		['it', 'Italiano'],
		['pl', 'Polski'],
		['ja', '日本語'],
		['zh', '中文'],
		['vi', 'Tiếng Việt'],
		['id', 'Bahasa Indonesia']
	];

	const features = [
		{
			title: 'Nothing in the way',
			text: 'No ads, autoplay videos, cookie walls or “are you a kid?” prompts. Just the article.',
			icon: 'M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3zm-3 9l2 2 4-4'
		},
		{
			title: 'Edit like a pro',
			text: 'Section editing, live preview, a changes view before you save, undo and history.',
			icon: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4'
		},
		{
			title: 'The whole community',
			text: 'Discussions, article comments and message walls, all in the same clean layout.',
			icon: 'M4 5h16v10H9l-5 4V5zm4 4h8m-8 3h5'
		},
		{
			title: 'Easy on the eyes',
			text: 'Readable type, a sticky table of contents, dark mode and a layout that fits your phone.',
			icon: 'M12 3a9 9 0 100 18 7 7 0 010-18z'
		}
	];

	// svelte-ignore state_referenced_locally
	let q = $state(data.q);
	// svelte-ignore state_referenced_locally
	let lang = $state(data.lang);
	let recent: Recent[] = $state([]);

	// Images that failed to load (some wikis point at files that no longer exist).
	// The check on mount catches failures that happened before hydration.
	let broken: Record<string, boolean> = $state({});
	function watchImage(node: HTMLImageElement, key: string) {
		const fail = () => (broken[key] = true);
		if (node.complete && node.naturalWidth === 0) fail();
		node.addEventListener('error', fail);
		return { destroy: () => node.removeEventListener('error', fail) };
	}
	let input: HTMLInputElement;
	let timer: ReturnType<typeof setTimeout>;

	const searching = $derived(!!navigating.to && navigating.to.url.pathname === '/');
	// Pasted Fandom links open directly instead of searching.
	const looksLikeLink = (s: string) => /fandom\.com|wikia\.(com|org)|:\/\//i.test(s);

	onMount(() => {
		try {
			recent = JSON.parse(localStorage.getItem('ff-recent') ?? '[]');
		} catch {}
	});

	function onWindowKey(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) {
			e.preventDefault();
			input.focus();
		}
	}

	function search(immediate = false) {
		clearTimeout(timer);
		const run = () => {
			const query = q.trim();
			if (looksLikeLink(query)) return;
			const params = new URLSearchParams();
			if (query) params.set('q', query);
			if (lang) params.set('lang', lang);
			const qs = params.toString();
			goto(qs ? `/?${qs}` : '/', { replace: true, reset: false });
		};
		if (immediate) run();
		else timer = setTimeout(run, 300);
	}

	function submit(e: SubmitEvent) {
		const query = q.trim();
		e.preventDefault();
		if (!query) return;
		if (looksLikeLink(query)) {
			goto(`/go?u=${encodeURIComponent(query)}`);
		} else if (data.search?.results.length && data.q === query) {
			// Enter on a finished search opens the top result.
			goto(`/${data.search.results[0].id}`);
		} else {
			search(true);
		}
	}

	function pageLink(p: number) {
		const params = new URLSearchParams({ q: data.q });
		if (data.lang) params.set('lang', data.lang);
		if (p) params.set('page', String(p));
		return `/?${params}`;
	}

	function forget(id: string) {
		recent = recent.filter((w) => w.id !== id);
		localStorage.setItem('ff-recent', JSON.stringify(recent));
	}

	function ago(at?: number) {
		if (!at) return '';
		const m = Math.round((Date.now() - at) / 60000);
		if (m < 1) return 'just now';
		if (m < 60) return `${m} min ago`;
		const h = Math.round(m / 60);
		if (h < 24) return `${h} h ago`;
		const d = Math.round(h / 24);
		return d === 1 ? 'yesterday' : `${d} days ago`;
	}
</script>

<svelte:window onkeydown={onWindowKey} />

<svelte:head>
	<title>{data.q ? `${data.q} · ` : ''}FanFront</title>
</svelte:head>

<div class="page" class:compact={!!data.q}>
	<div class="glow" aria-hidden="true"></div>

	<header class="top">
		<a class="brand" href="/"><LogoMark size={22} />FanFront</a>
	</header>

	<section class="hero">
		{#if !data.q}
			<p class="eyebrow">A calmer way to read Fandom</p>
			<h1>Every Fandom wiki.<br /><em>None of the clutter.</em></h1>
			<p class="lede">
				Search any of Fandom's wikis and read, edit and discuss them without ads, pop-ups or
				age prompts.
			</p>
		{/if}

		<form method="get" class="search" onsubmit={submit} class:busy={searching}>
			<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
			</svg>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				bind:this={input}
				name="q"
				type="search"
				placeholder="Search for a fandom, or paste a link…"
				autofocus
				autocomplete="off"
				spellcheck="false"
				bind:value={q}
				oninput={() => search()}
			/>
			<select name="lang" bind:value={lang} onchange={() => search(true)} aria-label="Language">
				{#each languages as [code, label] (code)}
					<option value={code}>{label}</option>
				{/each}
			</select>
			<button class="go">{looksLikeLink(q) ? 'Open' : 'Search'}</button>
		</form>
		{#if !data.q}
			<p class="hint">Try “one piece”, “zelda” or “star wars”<span class="kbd-hint"> · press <kbd>/</kbd> to search</span></p>
		{/if}
		{#if page.url.searchParams.has('bad')}
			<p class="notice error">That doesn't look like a Fandom wiki name or link.</p>
		{/if}
	</section>

	{#if data.search}
		<section class="results" class:stale={searching}>
			{#if data.search.error}
				<p class="notice error">{data.search.error}</p>
			{:else if !data.search.results.length}
				<div class="empty">
					<p class="big">No wikis found for “{data.q}”.</p>
					<p class="muted">Check the spelling, or try another language.</p>
				</div>
			{:else}
				<p class="count muted">
					{data.search.total.toLocaleString()} wikis found{data.search.pages > 1
						? ` · page ${data.search.page + 1} of ${data.search.pages}`
						: ''}
				</p>
				<div class="grid">
					{#each data.search.results as w, i (w.id)}
						<a class="card" href="/{w.id}" style="--i:{i}">
							<div class="thumb">
								{#if w.thumbnail && !broken[`t:${w.id}`]}
									<img src={w.thumbnail} alt="" loading="lazy" referrerpolicy="no-referrer" use:watchImage={`t:${w.id}`} />
								{:else}
									<span>{w.name.slice(0, 1)}</span>
								{/if}
							</div>
							<div class="body">
								<div class="name">{w.name}</div>
								<div class="tags">
									{#if w.language}<span class="tag">{w.language}</span>{/if}
									{#if w.hub}<span class="tag">{w.hub}</span>{/if}
									{#if w.pageCount}<span class="tag">{w.pageCount.toLocaleString()}+ pages</span>{/if}
									{#if data.indie?.[w.id]}<span class="tag indie" title="Also at {data.indie[w.id].url}">Moved: {data.indie[w.id].name}</span>{/if}
								</div>
								{#if w.description}<p class="desc">{w.description}</p>{/if}
							</div>
						</a>
					{/each}
				</div>
				{#if data.search.pages > 1}
					<div class="pager">
						{#if data.search.page > 0}
							<a class="btn" href={pageLink(data.search.page - 1)}>← Previous</a>
						{/if}
						{#if data.search.page + 1 < data.search.pages}
							<a class="btn" href={pageLink(data.search.page + 1)}>Next →</a>
						{/if}
					</div>
				{/if}
			{/if}
		</section>
	{:else}
		{#if recent.length}
			<section class="block">
				<h2>Continue reading</h2>
				<div class="recent">
					{#each recent as w, i (w.id)}
						<div class="rcard" style="--i:{i}">
							<a class="rlink" href={w.lastPath ?? `/${w.id}`}>
								<div class="rlogo">
									{#if w.logo && !broken[`r:${w.id}`]}
										<img src={w.logo} alt="" referrerpolicy="no-referrer" use:watchImage={`r:${w.id}`} />
									{:else}
										<span>{w.name.slice(0, 1)}</span>
									{/if}
								</div>
								<div class="rbody">
									<div class="rname">{w.name}</div>
									<div class="rlast">{w.lastTitle ?? 'Main page'}</div>
									{#if w.at}<div class="rtime">{ago(w.at)}</div>{/if}
								</div>
							</a>
							<button class="x" title="Remove from this list" aria-label="Remove {w.name}" onclick={() => forget(w.id)}>×</button>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<section class="block">
			<h2>Why FanFront</h2>
			<div class="features">
				{#each features as f (f.title)}
					<div class="feature">
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d={f.icon} /></svg>
						<h3>{f.title}</h3>
						<p>{f.text}</p>
					</div>
				{/each}
			</div>
		</section>

		<footer class="foot muted">
			Wiki content comes from Fandom and its communities under each wiki's own license (usually
			CC BY-SA). FanFront is not affiliated with Fandom.
			<form class="indie-pref" method="post" action="/settings/indie">
				<input type="hidden" name="back" value="/" />
				<label>
					When a wiki has an independent home
					<select name="mode" value={data.mode} onchange={(e) => e.currentTarget.form?.requestSubmit()}>
						<option value="banner">show a note</option>
						<option value="redirect">go there</option>
						<option value="off">do nothing</option>
					</select>
				</label>
				<noscript><button>Save</button></noscript>
				<span>
					· list from <a href="https://github.com/IndieWikiBuddy/indie-wiki-buddy" rel="noopener">Indie Wiki Buddy</a>
				</span>
			</form>
			<p class="version">
				FanFront {data.version || '(unknown version)'}{data.update ? ` · ${data.update.behind} behind` : ''}
			</p>
		</footer>
	{/if}
</div>

<style>
	.page {
		max-width: 1080px;
		margin: 0 auto;
		padding: 0 1.5rem 4rem;
		isolation: isolate;
	}
	/* Positioned against the viewport-wide body, so it never causes sideways scroll. */
	.glow {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 620px;
		overflow: hidden;
		z-index: -1;
		pointer-events: none;
		background:
			radial-gradient(40% 55% at 22% 30%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%),
			radial-gradient(35% 50% at 78% 20%, color-mix(in srgb, var(--link) 18%, transparent), transparent 70%),
			radial-gradient(30% 40% at 55% 70%, color-mix(in srgb, #d9a441 14%, transparent), transparent 70%);
		filter: blur(10px);
		mask-image: linear-gradient(to bottom, #000 55%, transparent);
	}
	.top {
		padding: 1.25rem 0;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		font-family: var(--serif);
		font-weight: 700;
		font-size: 1.3rem;
		letter-spacing: -0.01em;
		color: var(--text);
	}
	.brand:hover {
		text-decoration: none;
	}

	/* Hero */
	.hero {
		text-align: center;
		padding: 9vh 0 2.5rem;
		transition: padding 0.25s;
	}
	.compact .hero {
		padding: 1rem 0 1.5rem;
	}
	.eyebrow {
		display: inline-block;
		margin: 0 0 1.2rem;
		padding: 0.3em 0.9em;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: color-mix(in srgb, var(--surface) 70%, transparent);
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		color: var(--muted);
	}
	h1 {
		font-family: var(--serif);
		font-weight: 600;
		font-size: clamp(2.4rem, 6vw, 4.2rem);
		line-height: 1.05;
		letter-spacing: -0.02em;
		margin: 0;
	}
	h1 em {
		color: var(--accent);
	}
	.lede {
		max-width: 560px;
		margin: 1.2rem auto 2.2rem;
		font-size: 1.12rem;
		color: var(--muted);
	}

	/* Search */
	.search {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.25rem;
		max-width: 720px;
		margin: 0 auto;
		padding: 0.4rem;
		border-radius: 16px;
		background: var(--surface);
		border: 1px solid var(--border);
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.04),
			0 12px 40px -12px rgb(0 0 0 / 0.18);
		transition: box-shadow 0.2s, border-color 0.2s;
	}
	.search:focus-within {
		border-color: var(--accent);
		box-shadow:
			0 0 0 4px var(--accent-soft),
			0 12px 40px -12px rgb(0 0 0 / 0.22);
	}
	.search.busy::after {
		content: '';
		position: absolute;
		left: 16px;
		right: 16px;
		bottom: -1px;
		height: 2px;
		border-radius: 2px;
		background: linear-gradient(90deg, transparent, var(--accent), transparent);
		animation: sweep 1s linear infinite;
	}
	@keyframes sweep {
		from {
			transform: translateX(-30%);
		}
		to {
			transform: translateX(30%);
		}
	}
	.icon {
		flex: 0 0 20px;
		width: 20px;
		height: 20px;
		margin-left: 0.7rem;
		fill: none;
		stroke: var(--muted);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.search input {
		flex: 1;
		min-width: 0;
		border: none;
		outline: none;
		background: none;
		padding: 0.75rem 0.5rem;
		font-size: 1.08rem;
	}
	.search select {
		border: none;
		outline: none;
		background: var(--surface-2);
		border-radius: 10px;
		padding: 0.55rem 0.6rem;
		font-size: 0.85rem;
		color: var(--muted);
		cursor: pointer;
	}
	.go {
		border: none;
		border-radius: 11px;
		padding: 0.7rem 1.3rem;
		background: var(--accent);
		color: #fff;
		font-weight: 600;
		cursor: pointer;
	}
	.go:hover {
		filter: brightness(1.08);
	}
	.hint {
		margin: 1rem 0 0;
		font-size: 0.85rem;
		color: var(--muted);
	}
	kbd {
		font-family: var(--mono);
		font-size: 0.78rem;
		padding: 0.05em 0.45em;
		border-radius: 5px;
		border: 1px solid var(--border);
		border-bottom-width: 2px;
		background: var(--surface);
	}
	.notice {
		max-width: 720px;
		margin: 1rem auto 0;
	}

	/* Sections */
	.block {
		margin-top: 3.5rem;
	}
	h2 {
		font-size: 0.78rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		color: var(--muted);
		margin: 0 0 1rem;
	}

	/* Continue reading */
	.recent {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		gap: 0.75rem;
	}
	.rcard {
		position: relative;
		animation: rise 0.35s ease-out both;
		animation-delay: calc(var(--i) * 30ms);
	}
	.rlink {
		display: flex;
		gap: 0.8rem;
		align-items: center;
		padding: 0.8rem;
		border-radius: 14px;
		background: var(--surface);
		border: 1px solid var(--border);
		color: var(--text);
		transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
	}
	.rlink:hover {
		text-decoration: none;
		transform: translateY(-2px);
		border-color: var(--accent);
		box-shadow: 0 10px 30px -14px rgb(0 0 0 / 0.3);
	}
	.rlogo {
		flex: 0 0 56px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 10px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.rlogo img {
		max-width: 52px;
		max-height: 40px;
		object-fit: contain;
		/* Outline so white wordmarks show on light tiles (and dark ones on dark). */
		filter: drop-shadow(0 0 1px rgb(0 0 0 / 0.55)) drop-shadow(0 0 0.5px rgb(255 255 255 / 0.4));
	}
	.rlogo span,
	.thumb span {
		font-family: var(--serif);
		font-size: 1.4rem;
		color: var(--accent);
	}
	.rbody {
		min-width: 0;
	}
	.rname {
		font-weight: 600;
		font-size: 0.95rem;
	}
	.rlast {
		font-size: 0.85rem;
		color: var(--link);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.rtime {
		font-size: 0.72rem;
		color: var(--muted);
	}
	.x {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: none;
		background: var(--surface-2);
		color: var(--muted);
		cursor: pointer;
		opacity: 0;
		transition: opacity 0.15s;
	}
	.rcard:hover .x,
	.x:focus-visible {
		opacity: 1;
	}
	@media (hover: none) {
		.x {
			opacity: 1;
		}
		.kbd-hint {
			display: none;
		}
	}

	/* Features */
	.features {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 0.75rem;
	}
	.feature {
		padding: 1.2rem;
		border-radius: 14px;
		background: color-mix(in srgb, var(--surface) 80%, transparent);
		border: 1px solid var(--border);
	}
	.feature svg {
		width: 36px;
		height: 36px;
		padding: 7px;
		border-radius: 10px;
		background: var(--accent-soft);
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.feature h3 {
		margin: 0.8rem 0 0.3rem;
		font-size: 1rem;
	}
	.feature p {
		margin: 0;
		font-size: 0.88rem;
		color: var(--muted);
		line-height: 1.5;
	}
	.foot {
		margin-top: 4rem;
		text-align: center;
		font-size: 0.8rem;
	}

	/* Results */
	.results {
		transition: opacity 0.15s;
	}
	.results.stale {
		opacity: 0.55;
	}
	.count {
		font-size: 0.85rem;
		margin: 0 0 0.8rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 0.75rem;
	}
	.card {
		display: flex;
		gap: 0.9rem;
		padding: 0.9rem;
		border-radius: 14px;
		background: var(--surface);
		border: 1px solid var(--border);
		color: var(--text);
		min-width: 0;
		transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
		animation: rise 0.3s ease-out both;
		animation-delay: calc(min(var(--i), 12) * 20ms);
	}
	.card:hover {
		text-decoration: none;
		transform: translateY(-2px);
		border-color: var(--accent);
		box-shadow: 0 10px 30px -14px rgb(0 0 0 / 0.3);
	}
	.thumb {
		flex: 0 0 56px;
		height: 56px;
		border-radius: 12px;
		background: var(--surface-2);
		display: grid;
		place-items: center;
		overflow: hidden;
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		min-width: 0;
	}
	.name {
		font-weight: 600;
		line-height: 1.3;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-top: 0.3rem;
	}
	.tag {
		font-size: 0.7rem;
		padding: 0.05em 0.5em;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--muted);
	}
	.tag.indie {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.version {
		margin: 0.5rem 0 0;
		font-family: var(--mono);
		font-size: 0.75rem;
	}
	.indie-pref {
		margin-top: 0.75rem;
	}
	.indie-pref select {
		font: inherit;
		color: inherit;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 0.1em 0.3em;
	}
	.desc {
		margin: 0.4rem 0 0;
		font-size: 0.82rem;
		color: var(--muted);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.empty {
		text-align: center;
		padding: 3rem 0;
	}
	.big {
		font-size: 1.15rem;
		margin: 0 0 0.3rem;
	}
	.pager {
		display: flex;
		justify-content: center;
		gap: 0.5rem;
		margin-top: 1.5rem;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.card,
		.rcard {
			animation: none;
		}
	}
	@media (max-width: 600px) {
		.hero {
			padding-top: 5vh;
		}
		.search {
			flex-wrap: wrap;
		}
		.search input {
			flex-basis: calc(100% - 40px);
		}
		.search select {
			flex: 1;
		}
	}
</style>
