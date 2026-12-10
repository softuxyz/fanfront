// Fandom's on-site notifications live on a separate service
// (services.fandom.com/on-site-notifications), not in MediaWiki (Fandom has no
// Echo, so meta=notifications is unrecognised). The service authenticates with
// Fandom's own login cookie (access_token on .fandom.com); whether a MediaWiki
// bot-password session carries it is not guaranteed, so every call here can
// answer `unauthorized` and callers fall back to linking to Fandom.
import type { Session } from '#lib/server/session.ts';

const BASE = 'https://services.fandom.com/on-site-notifications';
const USER_AGENT = 'fanfront/0.1 (self-hosted Fandom reader)';

export interface Notification {
	id: string;
	type: string;
	/** Human-readable summary built from the notification type. */
	text: string;
	title?: string;
	snippet?: string;
	/** Link on fandom.com the notification points to. */
	uri?: string;
	actor?: string;
	actorAvatar?: string;
	actors: number;
	when?: string;
	read: boolean;
	community?: string;
}

export type NotificationsResult =
	| { ok: true; unread: number; items: Notification[] }
	| { ok: false; reason: 'unauthorized' | 'error'; message?: string };

async function call(session: Session, path: string, init: RequestInit = {}): Promise<Response> {
	const url = BASE + path;
	const headers: Record<string, string> = {
		'User-Agent': USER_AGENT,
		Accept: 'application/json',
		...(init.headers as Record<string, string>)
	};
	const cookie = await session.jar.getCookieString(url);
	if (cookie) headers.Cookie = cookie;
	const res = await fetch(url, { ...init, headers, redirect: 'manual', signal: AbortSignal.timeout(10000) });
	for (const c of res.headers.getSetCookie()) await session.jar.setCookie(c, url, { ignoreError: true });
	return res;
}

const VERBS: Record<string, string> = {
	'discussion-upvote-post': 'upvoted your post',
	'discussion-upvote-reply': 'upvoted your reply',
	'discussion-reply': 'replied to',
	'discussion-post': 'posted',
	'post-at-mention': 'mentioned you in',
	'thread-at-mention': 'mentioned you in',
	'message-wall-post': 'left a message on your wall',
	'message-wall-reply': 'replied on a message wall',
	'message-wall-thread': 'left a message on your wall',
	'article-comment-reply': 'replied to your comment on',
	'article-comment-at-mention': 'mentioned you in a comment on',
	'talk-page-message': 'left a message on your talk page',
	'announcement-target': 'made an announcement',
	announcement: 'made an announcement'
};

function describe(type: string, actor: string | undefined, actors: number): string {
	const who = actor ? (actors > 1 ? `${actor} and ${actors - 1} other${actors > 2 ? 's' : ''}` : actor) : 'Someone';
	const verb = VERBS[type] ?? type.replace(/[-_]/g, ' ');
	return `${who} ${verb}`;
}

function str(v: unknown): string | undefined {
	return typeof v === 'string' && v ? v : undefined;
}

function normalise(n: any, i: number): Notification {
	const latest = n?.events?.latestEvent ?? {};
	const actorObj = latest.causedBy ?? n?.events?.latestActors?.[0] ?? {};
	const actors = Number(n?.events?.totalUniqueActors ?? 1) || 1;
	const type = str(n?.type) ?? 'notification';
	const actor = str(actorObj.name);
	return {
		id: String(n?.refersTo?.id ?? n?.id ?? i) + ':' + String(latest.when ?? i),
		type,
		text: describe(type, actor, actors),
		title: str(n?.refersTo?.title),
		snippet: str(n?.refersTo?.snippet),
		uri: str(latest.uri) ?? str(n?.refersTo?.uri),
		actor,
		actorAvatar: str(actorObj.avatarUrl),
		actors,
		when: str(latest.when),
		read: !!n?.read,
		community: str(n?.community?.name)
	};
}

export async function getNotifications(session: Session, limit = 15): Promise<NotificationsResult> {
	try {
		const [countRes, listRes] = await Promise.all([
			call(session, '/notifications/unread-count'),
			call(session, `/notifications?contentType=all&limit=${limit}`)
		]);
		if (countRes.status === 401 || listRes.status === 401 || countRes.status === 403) {
			return { ok: false, reason: 'unauthorized' };
		}
		if (!countRes.ok || !listRes.ok) {
			return { ok: false, reason: 'error', message: `HTTP ${countRes.ok ? listRes.status : countRes.status}` };
		}
		const count = await countRes.json();
		const list = await listRes.json();
		const raw: any[] = Array.isArray(list?.notifications) ? list.notifications : [];
		const items = raw.map(normalise);
		const unread = Number(count?.unreadCount ?? count?.count ?? items.filter((n) => !n.read).length) || 0;
		return { ok: true, unread, items };
	} catch (e) {
		return { ok: false, reason: 'error', message: (e as Error).message };
	}
}

export async function markAllRead(session: Session): Promise<boolean> {
	try {
		const res = await call(session, '/notifications/mark-all-as-read', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ since: new Date().toISOString() })
		});
		return res.ok;
	} catch {
		return false;
	}
}
