<script lang="ts">
	import { REPORTS } from '#lib/special.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const w = $derived(`/${data.wiki}`);

	const groups = $derived([
		{
			name: 'Lists of pages',
			items: [
				['All pages', `${w}/special/allpages`],
				['Pages by prefix', `${w}/special/allpages?prefix=`],
				['New pages', `${w}/special/newpages`],
				['Categories', `${w}/special/categories`],
				['Random page', `${w}/random`]
			]
		},
		{
			name: 'Recent activity',
			items: [
				['Recent changes', `${w}/recent`],
				['Logs', `${w}/special/log`],
				['New files', `${w}/special/files`],
				...(data.user
					? [
							['My contributions', `${w}/contributions/${encodeURIComponent(data.user.replace(/ /g, '_'))}`],
							['Watchlist', `${w}/watchlist`]
						]
					: [])
			]
		},
		{
			name: 'Files and users',
			items: [
				['File list', `${w}/special/files`],
				...(data.user ? [['Upload a file', `${w}/upload`]] : []),
				['Users', `${w}/special/users`],
				['Administrators', `${w}/special/users?group=sysop`],
				['Search', `${w}/search`]
			]
		},
		{
			name: 'Maintenance reports',
			items: Object.entries(REPORTS).map(([k, label]) => [label, `${w}/special/report/${k}`])
		}
	]);
</script>

<svelte:head>
	<title>Special pages · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<h1 class="page-title">Special pages</h1>
	<p class="muted">Tools and lists for {data.site.name}. Anything not listed here opens on Fandom.</p>
	<div class="grid">
		{#each groups as g (g.name)}
			<section>
				<h2>{g.name}</h2>
				<ul>
					{#each g.items as [label, href] (href)}<li><a {href}>{label}</a></li>{/each}
				</ul>
			</section>
		{/each}
	</div>
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 1rem 2rem;
	}
	h2 {
		font-size: 1.05rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.3rem;
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.95rem;
	}
	li {
		padding: 0.15rem 0;
	}
</style>
