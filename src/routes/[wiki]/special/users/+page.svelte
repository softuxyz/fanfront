<script lang="ts">
	import { page } from '$app/state';
	import { formatDate, userUrl } from '#lib/wiki.ts';
	import { withParams } from '#lib/components/tools/query.ts';
	import '#lib/components/tools/tools.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.groups[data.group] ?? 'Users'} · {data.site.name}</title>
</svelte:head>

<div class="sp-wrap">
	<p class="muted tool-crumb"><a href="/{data.wiki}/special">Special pages</a></p>
	<h1 class="page-title">{data.groups[data.group] ?? 'Users'}</h1>

	<form class="sp-filters" method="get">
		<select class="input" name="group" value={data.group} aria-label="Group">
			{#each Object.entries(data.groups) as [k, label] (k)}<option value={k}>{label}</option>{/each}
		</select>
		<input class="input" name="from" value={data.from} placeholder="Start at…" aria-label="Start at" />
		<button class="btn">Go</button>
	</form>

	{#if data.users.length}
		<ul class="list">
			{#each data.users as u (u.name)}
				<li>
					<a href={userUrl(data.wiki, u.name)}><strong>{u.name}</strong></a>
					{#each u.groups as g (g)}<span class="sp-tag">{g}</span>{/each}
					<div class="muted sp-meta">
						{u.editcount.toLocaleString()} edits
						{#if u.registration}· joined {formatDate(u.registration)}{/if}
						· <a href="/{data.wiki}/contributions/{encodeURIComponent(u.name.replace(/ /g, '_'))}">contributions</a>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">No users found.</p>
	{/if}
	<p class="sp-pager">
		{#if !data.first}<a class="btn" href={withParams(page.url, { continue: undefined })}>« First page</a>{/if}
		{#if data.next}<a class="btn" href={withParams(page.url, { continue: data.next })}>Next page →</a>{/if}
	</p>
</div>
