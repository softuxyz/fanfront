<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { discussionsAction } from './api.ts';
	import { imageUrl, type DPoll } from './types.ts';

	let { poll, wiki, user, interactive = false }: { poll: DPoll; wiki: string; user?: string; interactive?: boolean } =
		$props();

	let busy = $state(false);
	let err = $state('');
	const voted = $derived(!!poll.userVotes?.length);
	const canVote = $derived(interactive && !!user && !voted);

	function pct(v: number) {
		return poll.totalVotes ? Math.round((v / poll.totalVotes) * 100) : 0;
	}

	async function vote(answerId: number) {
		busy = true;
		err = '';
		try {
			await discussionsAction(wiki, { action: 'poll', pollId: poll.id, answerId });
			await invalidateAll();
		} catch (e) {
			err = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<div class="poll">
	{#if poll.question}<p class="q">{poll.question}</p>{/if}
	<ul>
		{#each poll.answers as a (a.id)}
			{@const mine = poll.userVotes?.includes(a.id)}
			<li class:mine>
				{#if canVote}
					<button class="ans" disabled={busy} onclick={() => vote(a.id)}>
						{#if a.image}<img src={imageUrl(a.image, 120)} alt="" referrerpolicy="no-referrer" />{/if}
						<span class="label">{a.text}</span>
					</button>
				{:else}
					<div class="ans">
						<span class="bar" style:width="{pct(a.votes)}%"></span>
						{#if a.image}<img src={imageUrl(a.image, 120)} alt="" referrerpolicy="no-referrer" />{/if}
						<span class="label">{a.text}{#if mine} ✓{/if}</span>
						<span class="pct">{pct(a.votes)}%</span>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	<p class="meta muted">
		{poll.totalVotes} vote{poll.totalVotes === 1 ? '' : 's'}
		{#if interactive && !user}· <a href="/{wiki}/login">Log in to vote</a>{/if}
	</p>
	{#if err}<p class="notice error">{err}</p>{/if}
</div>

<style>
	.poll {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.8em 1em;
		background: var(--surface);
		margin: 0.6em 0;
	}
	.q {
		font-weight: 600;
		margin: 0 0 0.5em;
	}
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.4em;
	}
	.ans {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.6em;
		width: 100%;
		padding: 0.45em 0.7em;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface-2);
		overflow: hidden;
		text-align: left;
		font-size: 0.9rem;
	}
	button.ans {
		cursor: pointer;
		background: var(--surface);
	}
	button.ans:hover {
		border-color: var(--accent);
	}
	.bar {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--accent-soft);
		z-index: 0;
	}
	.mine .ans {
		border-color: var(--accent);
	}
	img,
	.label,
	.pct {
		position: relative;
		z-index: 1;
	}
	img {
		width: 40px;
		height: 40px;
		object-fit: cover;
		border-radius: 6px;
	}
	.label {
		flex: 1;
	}
	.pct {
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.meta {
		margin: 0.5em 0 0;
		font-size: 0.82rem;
	}
</style>
