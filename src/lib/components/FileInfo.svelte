<script lang="ts">
	// File: page header: the media itself, upload history, usage and duplicates.
	import { formatDate, pageUrl, titleToPath, userUrl } from '#lib/wiki.ts';

	interface Version {
		timestamp: string;
		user: string;
		size: number;
		width?: number;
		height?: number;
		comment: string;
		url: string;
		thumburl?: string;
		mime: string;
	}
	interface Info {
		title: string;
		exists: boolean;
		repository?: string;
		versions: Version[];
		usage: { title: string; redirect: boolean }[];
		moreUsage: boolean;
		duplicates: string[];
		error?: string;
	}

	let { wiki, title, user }: { wiki: string; title: string; user?: string } = $props();

	let info: Info | undefined = $state();
	let failed = $state('');

	$effect(() => {
		const url = `/${wiki}/api/tools/fileinfo?title=${encodeURIComponent(title)}`;
		let stale = false;
		info = undefined;
		failed = '';
		fetch(url)
			.then((r) => r.json())
			.then((d: Info) => {
				if (stale) return;
				if (d.error) failed = d.error;
				else info = d;
			})
			.catch((e) => {
				if (!stale) failed = (e as Error).message;
			});
		return () => {
			stale = true;
		};
	});

	const cur = $derived(info?.versions[0]);
	const kind = $derived.by(() => {
		const m = cur?.mime ?? '';
		if (m.startsWith('image/')) return 'image';
		if (m.startsWith('video/') && !/youtube|vimeo|dailymotion/.test(m)) return 'video';
		if (m.startsWith('audio/') || m === 'application/ogg') return 'audio';
		return 'other';
	});
	const fileName = $derived((info?.title ?? title).replace(/^[^:]+:/, ''));

	function bytes(n: number): string {
		if (n < 1024) return `${n} B`;
		if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
		return `${(n / 1024 / 1024).toFixed(2)} MB`;
	}
</script>

<section class="fileinfo">
	{#if failed}
		<p class="notice error">Couldn't load file information: {failed}</p>
	{:else if !info}
		<p class="muted">Loading file…</p>
	{:else if !cur}
		<p class="notice">
			No file has been uploaded under this name.
			{#if user}<a href="/{wiki}/upload?target={encodeURIComponent(fileName)}">Upload it</a>.{/if}
		</p>
	{:else}
		<figure class="media">
			{#if kind === 'image'}
				<a href={cur.url} target="_blank" rel="noopener noreferrer">
					<img src={cur.thumburl ?? cur.url} alt={fileName} referrerpolicy="no-referrer" />
				</a>
			{:else if kind === 'video'}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video src={cur.url} controls preload="metadata"></video>
			{:else if kind === 'audio'}
				<audio src={cur.url} controls preload="metadata"></audio>
			{:else}
				<a class="btn" href={cur.url} target="_blank" rel="noopener noreferrer">Open file ↗</a>
			{/if}
			<figcaption class="muted">
				{#if cur.width && cur.height}{cur.width} × {cur.height} px ·{/if}
				{bytes(cur.size)} · {cur.mime}
				· <a href={cur.url} target="_blank" rel="noopener noreferrer">Original file</a>
			</figcaption>
		</figure>

		{#if info.repository && info.repository !== 'local'}
			<p class="notice">This file comes from a shared repository ({info.repository}).</p>
		{/if}

		<h2>File history</h2>
		<div class="table-wrap">
			<table>
				<thead>
					<tr><th>Date</th><th></th><th>Dimensions</th><th>User</th><th>Comment</th></tr>
				</thead>
				<tbody>
					{#each info.versions as v, i (v.timestamp + i)}
						<tr>
							<td>
								<a href={v.url} target="_blank" rel="noopener noreferrer">{formatDate(v.timestamp)}</a>
								{#if i === 0}<span class="cur">current</span>{/if}
							</td>
							<td class="thumb">
								{#if v.mime.startsWith('image/')}
									<img src={v.thumburl ?? v.url} alt="" loading="lazy" referrerpolicy="no-referrer" />
								{/if}
							</td>
							<td class="nowrap">
								{#if v.width && v.height}{v.width} × {v.height}<br />{/if}
								<span class="muted">{bytes(v.size)}</span>
							</td>
							<td>{#if v.user}<a href={userUrl(wiki, v.user)}>{v.user}</a>{/if}</td>
							<td class="comment">{v.comment}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if user}
			<p>
				<a class="btn" href="/{wiki}/upload?target={encodeURIComponent(fileName)}&reupload=1">Upload a new version</a>
			</p>
		{/if}

		<h2>File usage</h2>
		{#if info.usage.length}
			<ul class="usage">
				{#each info.usage as u (u.title)}
					<li><a href={pageUrl(wiki, u.title)}>{u.title}</a>{#if u.redirect} <span class="muted">(redirect)</span>{/if}</li>
				{/each}
			</ul>
			{#if info.moreUsage}
				<p><a href="/{wiki}/links/{titleToPath(info.title)}">More pages use this file…</a></p>
			{/if}
		{:else}
			<p class="muted">No pages use this file.</p>
		{/if}

		{#if info.duplicates.length}
			<h2>Duplicates</h2>
			<p class="muted">These files are exact copies of this one:</p>
			<ul class="usage">
				{#each info.duplicates as f (f)}
					<li><a href={pageUrl(wiki, `File:${f}`)}>{f}</a></li>
				{/each}
			</ul>
		{/if}
		<h2>Description</h2>
	{/if}
</section>

<style>
	.fileinfo {
		margin-bottom: 1.5rem;
	}
	.media {
		margin: 0 0 1rem;
		padding: 1rem;
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		text-align: center;
	}
	.media img,
	.media video {
		max-width: 100%;
		max-height: 70vh;
		height: auto;
	}
	.media audio {
		width: 100%;
		max-width: 520px;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.85rem;
	}
	h2 {
		font-size: 1.2rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.3rem;
		margin-top: 1.5rem;
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.88rem;
	}
	th,
	td {
		text-align: left;
		padding: 0.45em 0.6em;
		border-bottom: 1px solid var(--border);
		vertical-align: top;
	}
	th {
		color: var(--muted);
		font-weight: 600;
		font-size: 0.8rem;
	}
	.thumb img {
		max-width: 90px;
		max-height: 70px;
		object-fit: contain;
	}
	.nowrap {
		white-space: nowrap;
	}
	.comment {
		color: var(--muted);
		font-style: italic;
	}
	.cur {
		display: inline-block;
		margin-left: 0.4em;
		font-size: 0.72rem;
		padding: 0 0.45em;
		border-radius: 4px;
		background: var(--accent-soft);
		color: var(--accent);
	}
	.usage {
		columns: 2 260px;
		padding-left: 1.2em;
		font-size: 0.92rem;
	}
</style>
