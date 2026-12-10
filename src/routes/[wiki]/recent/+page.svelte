<script lang="ts">
	import ChangeRow from '#lib/components/ChangeRow.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Recent changes · {data.site.name}</title>
</svelte:head>

<div class="wrap">
	<div class="head">
		<h1 class="page-title">Recent changes</h1>
		<a class="btn" href={data.showBots ? '?' : '?bots'}>{data.showBots ? 'Hide' : 'Show'} bots</a>
	</div>
	<ul class="list">
		{#each data.changes as c (c.revid)}
			<ChangeRow wiki={data.wiki} change={c} showTitle />
		{/each}
	</ul>
</div>

<style>
	.wrap {
		max-width: 920px;
		margin: 0 auto;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 1rem;
	}
</style>
