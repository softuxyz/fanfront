<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import UpdateBanner from '#lib/components/UpdateBanner.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<!-- Apply the saved theme before first paint. -->
	{@html `<script>try{var t=localStorage.getItem('ff-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch(e){}</script>`}
</svelte:head>

{#if data.update}<UpdateBanner update={data.update} />{/if}

{@render children()}
