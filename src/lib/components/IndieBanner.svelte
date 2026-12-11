<script lang="ts">
	import { page } from '$app/state';
	import { indieUrl, type IndieMode, type IndieWiki } from '#lib/indie.ts';

	let { indie, mode, wiki }: { indie: IndieWiki; mode: IndieMode; wiki: string } = $props();

	const title = $derived(page.params.title?.replace(/_/g, ' '));
	const href = $derived(indieUrl(indie, title));
	const back = $derived(page.url.pathname + page.url.search);
	const kind = $derived(indie.official ? 'the official wiki' : 'an independent wiki');
	const reading = $derived(page.route.id === '/[wiki]/wiki/[...title]');

	let hidden = $state(false);
	$effect(() => {
		try {
			hidden = localStorage.getItem(`ff-indie-hide:${wiki}`) === '1';
		} catch {}
	});
	function hide() {
		hidden = true;
		try {
			localStorage.setItem(`ff-indie-hide:${wiki}`, '1');
		} catch {}
	}
</script>

{#if !hidden}
	<aside class="indie" aria-label="Independent wiki">
		{#if mode === 'redirect'}
			<p>
				Pages on this wiki open on <a {href} rel="noopener">{indie.name}</a>, {kind} for this topic.
				You're seeing Fandom's copy.
			</p>
		{:else}
			<p>
				<strong>{indie.name}</strong> is {kind} for this topic{indie.host ? `, hosted on ${indie.host}` : ''}. It's usually
				more up to date than Fandom's copy.
			</p>
		{/if}
		<div class="actions">
			{#if mode === 'redirect'}
				<form method="post" action="/settings/indie">
					<input type="hidden" name="mode" value="banner" />
					<input type="hidden" name="back" value={back} />
					<button class="link">Stop redirecting</button>
				</form>
			{:else}
				<a class="go" {href} rel="noopener">{reading && title ? 'Read this page there' : 'Go there'} →</a>
				<form method="post" action="/settings/indie">
					<input type="hidden" name="mode" value="redirect" />
					<input type="hidden" name="back" value={back} />
					<button class="link">Always go there</button>
				</form>
				<button class="link" onclick={hide}>Hide on this wiki</button>
			{/if}
		</div>
	</aside>
{/if}

<style>
	.indie {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.25rem;
		margin: 0 0 1.25rem;
		padding: 0.7rem 1rem;
		background: var(--accent-soft);
		border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
		border-radius: var(--radius);
		font-size: 0.9rem;
	}
	p {
		margin: 0;
		flex: 1 1 22rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1rem;
	}
	form {
		display: contents;
	}
	.go {
		font-weight: 600;
		color: var(--accent);
	}
	.link {
		background: none;
		border: 0;
		padding: 0;
		font: inherit;
		color: var(--muted);
		cursor: pointer;
	}
	.link:hover {
		color: var(--text);
		text-decoration: underline;
	}
</style>
