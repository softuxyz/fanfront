<script lang="ts">
	// The FanFront mark: a terracotta diamond in front of an amber one.
	let { size = 24, title }: { size?: number; title?: string } = $props();
</script>

<svg
	class="mark"
	viewBox="0 0 75 64"
	width={(size * 75) / 64}
	height={size}
	role={title ? 'img' : undefined}
	aria-hidden={title ? undefined : 'true'}
>
	{#if title}<title>{title}</title>{/if}
	<path fill="#D9A441" d="M42.5 2 72.5 32 42.5 62 12.5 32z" />
	<path fill="var(--accent, #B4401E)" d="M32 2 62 32 32 62 2 32z" />
</svg>

<style>
	.mark {
		display: inline-block;
		flex: none;
		vertical-align: middle;
	}
</style>
