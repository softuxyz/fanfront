<script lang="ts">
	import { page } from '$app/state';
	import { pageUrl, titleToPath } from '#lib/wiki.ts';

	let { wiki, username, user }: { wiki: string; username: string; user?: string } = $props();

	interface Profile {
		name: string;
		missing: boolean;
		anon: boolean;
		editcount?: number;
		registration?: string;
		fandomRegistration?: string;
		groups: string[];
		blocked: boolean;
		blockReason?: string;
		avatar?: string;
		realName?: string;
		bio?: string;
		website?: string;
		twitter?: string;
		facebook?: string;
		discord?: string;
		discussionPosts?: number;
		tags: string[];
	}

	const GROUPS: Record<string, string> = {
		sysop: 'Admin',
		bureaucrat: 'Bureaucrat',
		'content-moderator': 'Content moderator',
		threadmoderator: 'Discussions moderator',
		rollback: 'Rollback',
		bot: 'Bot',
		'bot-global': 'Global bot',
		staff: 'Fandom staff',
		soap: 'SOAP',
		helper: 'Fandom helper',
		'wiki-representative': 'Wiki representative',
		'wiki-specialist': 'Wiki specialist',
		'global-discussions-moderator': 'Global discussions moderator',
		'content-volunteer': 'Content volunteer',
		vanguard: 'Vanguard',
		'content-team-member': 'Content team',
		checkuser: 'CheckUser',
		chatmoderator: 'Chat moderator',
		'interface-admin': 'Interface admin'
	};
	// Internal Fandom groups that mean nothing to readers.
	const HIDDEN = new Set([
		'restricted-login',
		'sensitive-tool-access',
		'legal-image-reporting',
		'monetization-reviewer',
		'util',
		'request-to-be-forgotten-admin',
		'fandom-editor',
		'reviewer'
	]);

	let profile = $state<Profile | undefined>(undefined);
	let failed = $state(false);

	$effect(() => {
		const name = username;
		const w = wiki;
		profile = undefined;
		failed = false;
		const ctrl = new AbortController();
		fetch(`/${w}/api/user?name=${encodeURIComponent(name)}`, { signal: ctrl.signal })
			.then((r) => r.json())
			.then((d) => {
				if (d.error) failed = true;
				else profile = d;
			})
			.catch((e) => {
				if ((e as Error).name !== 'AbortError') failed = true;
			});
		return () => ctrl.abort();
	});

	const name = $derived(profile?.name ?? username.replace(/_/g, ' '));
	const groups = $derived(
		(profile?.groups ?? [])
			.filter((g) => !HIDDEN.has(g))
			.map((g) => GROUPS[g] ?? g.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase()))
	);
	// Fandom's own date is when the account was created; MediaWiki's can be later
	// (first visit to this wiki after Fandom's platform migration).
	const joined = $derived(
		profile?.fandomRegistration ??
			(profile?.registration
				? new Date(profile.registration).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
				: undefined)
	);
	const isSelf = $derived(!!user && user.replace(/_/g, ' ') === name);

	const here = $derived(decodeURIComponent(page.url.pathname));
	const tabs = $derived([
		{ label: 'User page', href: pageUrl(wiki, `User:${name}`) },
		{ label: 'Talk', href: pageUrl(wiki, `User talk:${name}`) },
		{ label: 'Message wall', href: `/${wiki}/wall/${titleToPath(name)}` },
		{ label: 'Contributions', href: `/${wiki}/contributions/${titleToPath(name)}` },
		{ label: 'Blog', href: `/${wiki}/blog/${titleToPath(name)}` }
	]);
	function current(href: string) {
		return here === decodeURIComponent(href);
	}
</script>

<section class="banner">
	<div class="top">
		{#if profile?.avatar}
			<img class="avatar" src={profile.avatar} alt="" referrerpolicy="no-referrer" />
		{:else}
			<div class="avatar letter" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</div>
		{/if}
		<div class="info">
			<div class="name-row">
				<h2 class="name">{name}</h2>
				{#if profile?.realName}<span class="muted">aka {profile.realName}</span>{/if}
				{#each groups as g (g)}<span class="chip">{g}</span>{/each}
				{#each profile?.tags ?? [] as t (t)}<span class="chip">{t}</span>{/each}
				{#if profile?.blocked}<span class="chip blocked" title={profile.blockReason}>Blocked</span>{/if}
				{#if isSelf}<span class="chip you">You</span>{/if}
			</div>
			{#if profile?.anon}
				<p class="muted stats">Anonymous editor (IP address)</p>
			{:else if profile?.missing}
				<p class="muted stats">This user account doesn't exist.</p>
			{:else if profile}
				<p class="muted stats">
					{#if profile.editcount !== undefined}<span><b>{profile.editcount.toLocaleString()}</b> edits</span>{/if}
					{#if profile.discussionPosts}<span><b>{profile.discussionPosts.toLocaleString()}</b> posts</span>{/if}
					{#if joined}<span>Joined {joined}</span>{/if}
				</p>
				{#if profile.bio}<p class="bio">{profile.bio}</p>{/if}
				{#if profile.website || profile.twitter || profile.facebook || profile.discord}
					<p class="social">
						{#if profile.website}
							<a href={profile.website} target="_blank" rel="noopener noreferrer nofollow">Website ↗</a>
						{/if}
						{#if profile.twitter}
							<a
								href="https://x.com/{encodeURIComponent(profile.twitter.replace(/^@/, ''))}"
								target="_blank"
								rel="noopener noreferrer nofollow">@{profile.twitter.replace(/^@/, '')} ↗</a
							>
						{/if}
						{#if profile.facebook}
							<a href={profile.facebook} target="_blank" rel="noopener noreferrer nofollow">Facebook ↗</a>
						{/if}
						{#if profile.discord}<span class="muted">Discord: {profile.discord}</span>{/if}
					</p>
				{/if}
			{:else if failed}
				<p class="muted stats">Couldn't load profile details.</p>
			{:else}
				<p class="muted stats">Loading profile…</p>
			{/if}
		</div>
	</div>
	<nav class="tabs">
		{#each tabs as t (t.label)}
			<a href={t.href} class:on={current(t.href)}>{t.label}</a>
		{/each}
	</nav>
</section>

<style>
	.banner {
		max-width: 1100px;
		margin: 0 auto 1.25rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.top {
		display: flex;
		gap: 1rem;
		padding: 1rem 1.25rem 0.75rem;
		align-items: flex-start;
	}
	.avatar {
		width: 84px;
		height: 84px;
		flex: none;
		border-radius: 50%;
		object-fit: cover;
		background: var(--surface-2);
		border: 1px solid var(--border);
	}
	.letter {
		display: grid;
		place-items: center;
		font-size: 2rem;
		font-weight: 700;
		color: var(--accent);
		background: var(--accent-soft);
	}
	.info {
		min-width: 0;
		flex: 1;
	}
	.name-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.name {
		margin: 0;
		font-size: 1.4rem;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.chip {
		font-size: 0.72rem;
		font-weight: 600;
		padding: 0.15em 0.6em;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		color: var(--muted);
	}
	.chip.you {
		background: var(--accent-soft);
		color: var(--accent);
		border-color: transparent;
	}
	.chip.blocked {
		background: var(--del);
		border-color: var(--del-strong);
		color: var(--text);
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin: 0.3rem 0 0;
		font-size: 0.88rem;
	}
	.stats b {
		color: var(--text);
	}
	.bio {
		margin: 0.5rem 0 0;
		font-size: 0.92rem;
		white-space: pre-line;
	}
	.social {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
	.tabs {
		display: flex;
		gap: 0.25rem;
		padding: 0 1rem;
		border-top: 1px solid var(--border);
		background: var(--surface-2);
		overflow-x: auto;
	}
	.tabs a {
		padding: 0.55rem 0.7rem;
		font-size: 0.88rem;
		color: var(--muted);
		border-bottom: 2px solid transparent;
		white-space: nowrap;
	}
	.tabs a:hover {
		color: var(--text);
		text-decoration: none;
	}
	.tabs a.on {
		color: var(--text);
		border-bottom-color: var(--accent);
	}
	@media (max-width: 600px) {
		.avatar {
			width: 56px;
			height: 56px;
		}
	}
</style>
