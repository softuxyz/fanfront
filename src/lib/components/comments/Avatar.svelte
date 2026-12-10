<script lang="ts">
	let { name, src, size = 32 }: { name: string; src?: string; size?: number } = $props();
	let broken = $state(false);
	const initial = $derived((name.trim()[0] ?? '?').toUpperCase());
</script>

<span class="avatar" style="--size:{size}px" aria-hidden="true">
	{#if src && !broken}
		<img {src} alt="" loading="lazy" referrerpolicy="no-referrer" onerror={() => (broken = true)} />
	{:else}
		{initial}
	{/if}
</span>

<style>
	.avatar {
		flex: none;
		display: inline-grid;
		place-items: center;
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		overflow: hidden;
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 600;
		font-size: calc(var(--size) * 0.45);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
