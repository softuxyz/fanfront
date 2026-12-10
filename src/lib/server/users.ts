// User profiles, contributions and the watchlist.
import { ApiError, MW } from '#lib/server/mw.ts';
import type { Session } from '#lib/server/session.ts';

const USER_AGENT = 'fanfront/0.1 (self-hosted Fandom reader)';

export interface UserProfile {
	name: string;
	missing: boolean;
	/** IP addresses (anonymous editors) have no account. */
	anon: boolean;
	id?: number;
	editcount?: number;
	registration?: string;
	/** Explicit (non-implicit) groups, e.g. sysop, bureaucrat, staff. */
	groups: string[];
	blocked: boolean;
	blockReason?: string;
	avatar?: string;
	/** Fandom profile fields (from the user-attribute service). */
	realName?: string;
	bio?: string;
	website?: string;
	twitter?: string;
	facebook?: string;
	discord?: string;
	/** Fandom's own (possibly formatted) numbers, used when MediaWiki has none. */
	fandomRegistration?: string;
	discussionPosts?: number;
	tags: string[];
}

const IMPLICIT = new Set(['*', 'user', 'autoconfirmed', 'emailconfirmed']);
const IP = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f:]+:[0-9a-f:]*)$/i;

async function json(url: string): Promise<any> {
	const res = await fetch(url, {
		headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
		signal: AbortSignal.timeout(8000)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res.json();
}

/** Fandom-wide profile attributes (avatar, bio, socials). Works without login. */
async function userAttributes(id: number): Promise<Record<string, string>> {
	const d = await json(`https://services.fandom.com/user-attribute/user/${id}`);
	const out: Record<string, string> = {};
	for (const p of d?._embedded?.properties ?? []) {
		if (typeof p?.name === 'string' && typeof p?.value === 'string') out[p.name] = p.value;
	}
	return out;
}

/** Fandom's UserProfile controller (masthead data). Often behind a bot check, so optional. */
async function profileData(mw: MW, id: number): Promise<any> {
	const d = await mw.nirvana('UserProfile', 'getUserData', { userId: id });
	return d?.userData;
}

function avatarThumb(url: string | undefined, size = 150): string | undefined {
	if (!url) return undefined;
	if (/^https:\/\/static\.wikia\.nocookie\.net\/[0-9a-f-]{36}$/i.test(url)) {
		return `${url}/thumbnail/width/${size}/height/${size}`;
	}
	return url.startsWith('https://') ? url : undefined;
}

export async function getUserProfile(wiki: string, name: string, session?: Session): Promise<UserProfile> {
	const mw = new MW(wiki, session);
	const base: UserProfile = { name, missing: false, anon: false, groups: [], blocked: false, tags: [] };
	if (IP.test(name)) return { ...base, anon: true };

	const d = await mw.get({
		action: 'query',
		list: 'users',
		ususers: name,
		usprop: 'groups|editcount|registration|blockinfo'
	});
	const u = d.query?.users?.[0];
	if (!u || u.missing || u.invalid) return { ...base, name: u?.name ?? name, missing: true };

	const p: UserProfile = {
		...base,
		name: u.name,
		id: u.userid,
		editcount: u.editcount,
		registration: u.registration ?? undefined,
		groups: (u.groups ?? []).filter((g: string) => !IMPLICIT.has(g)),
		blocked: !!u.blockid,
		blockReason: u.blockreason || undefined
	};

	const [attrs, prof] = await Promise.allSettled([userAttributes(u.userid), profileData(mw, u.userid)]);
	if (attrs.status === 'fulfilled') {
		const a = attrs.value;
		p.avatar = avatarThumb(a.avatar);
		p.realName = a.name || undefined;
		p.bio = a.bio || undefined;
		p.website = /^https?:\/\//i.test(a.website ?? '') ? a.website : undefined;
		p.twitter = a.twitter || undefined;
		p.facebook = /^https?:\/\//i.test(a.fbPage ?? '') ? a.fbPage : undefined;
		p.discord = a.discordHandle || undefined;
	}
	if (prof.status === 'fulfilled' && prof.value) {
		const v = prof.value;
		p.avatar ??= avatarThumb(v.avatar);
		if (typeof v.registration === 'string' && v.registration) p.fandomRegistration = v.registration;
		if (typeof v.posts === 'number' && v.posts > 0) p.discussionPosts = v.posts;
		if (Array.isArray(v.tags)) p.tags = v.tags.filter((t: unknown) => typeof t === 'string');
		if (v.isBlocked) p.blocked = true;
	}
	return p;
}

// --- Watching ----------------------------------------------------------------

export async function watchToken(mw: MW): Promise<string> {
	const d = await mw.get({ action: 'query', meta: 'tokens', type: 'watch' });
	return d.query.tokens.watchtoken;
}

/** Run `fn`, logging in again once if Fandom dropped the session. */
export async function withLogin<T>(mw: MW, fn: () => Promise<T>): Promise<T> {
	try {
		return await fn();
	} catch (e) {
		if (e instanceof ApiError && /notloggedin|badtoken|assertuserfailed|readapidenied/.test(e.code)) {
			await mw.ensureLogin();
			return fn();
		}
		throw e;
	}
}

export async function isWatched(mw: MW, title: string): Promise<boolean> {
	const d = await mw.get({ action: 'query', prop: 'info', inprop: 'watched', titles: title, assert: 'user' });
	return !!d.query?.pages?.[0]?.watched;
}

/** Watch or unwatch up to 50 titles at once. */
export async function setWatched(mw: MW, titles: string[], watch: boolean): Promise<void> {
	for (let i = 0; i < titles.length; i += 50) {
		const batch = titles.slice(i, i + 50);
		await withLogin(mw, async () =>
			mw.post({
				action: 'watch',
				titles: batch.join('|'),
				unwatch: !watch,
				token: await watchToken(mw),
				assert: 'user'
			})
		);
	}
}
