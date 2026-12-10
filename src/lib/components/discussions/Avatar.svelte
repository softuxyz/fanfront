<script lang="ts">
	import { avatarUrl, type DUser } from './types.ts';

	let { user, size = 32 }: { user: DUser; size?: number } = $props();
	const src = $derived(avatarUrl(user.avatar, size * 2));
</script>

{#if src}
	<img class="av" {src} alt="" width={size} height={size} loading="lazy" referrerpolicy="no-referrer" />
{:else}
	<span class="av ph" style:width="{size}px" style:height="{size}px" style:font-size="{size * 0.45}px" aria-hidden="true"
		>{user.name.slice(0, 1).toUpperCase()}</span
	>
{/if}

<style>
	.av {
		border-radius: 50%;
		flex-shrink: 0;
		object-fit: cover;
		background: var(--surface-2);
		display: inline-block;
		vertical-align: middle;
	}
	.ph {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 700;
	}
</style>
