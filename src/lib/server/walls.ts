// Fandom message walls (wikia.php?controller=Fandom\MessageWall\MessageWall).

import { ApiError, MW } from '#lib/server/mw.ts';
import { rewriteHtml } from '#lib/server/rewrite.ts';
import {
	EMPTY_ATTACHMENTS,
	epochIso,
	mapAuthor,
	renderModel,
	textToModel,
	writeToken,
	type Author
} from '#lib/server/comments.ts';

const CTRL = 'Fandom\\MessageWall\\MessageWall';

export interface WallThreadSummary {
	id: string;
	title: string;
	author: Author;
	created: string;
	/** Last activity (reply or edit). */
	modified?: string;
	replies: number;
	excerpt: string;
	locked: boolean;
}

export interface WallPost {
	id: string;
	author: Author;
	created: string;
	edited: boolean;
	html: string;
	upvotes: number;
}

export interface WallThread {
	id: string;
	title: string;
	locked: boolean;
	first: WallPost;
	replies: WallPost[];
	/** True when the thread has more replies than we fetched. */
	truncated: boolean;
}

/** Resolve a user name to { id, name }, or null when there is no such user. */
export async function wallOwner(mw: MW, name: string): Promise<{ id: number; name: string } | null> {
	const d = await mw.get({ action: 'query', list: 'users', ususers: name });
	const u = d.query?.users?.[0];
	if (!u || u.missing || u.invalid || !u.userid) return null;
	return { id: u.userid, name: u.name };
}

function pivotOf(href: unknown): string | undefined {
	if (typeof href !== 'string') return undefined;
	return href.match(/[?&]pivot=(\d+)/)?.[1];
}

function isMissingWall(e: unknown) {
	return e instanceof ApiError && e.code === 'nirvana' && /does not exist/i.test(e.info);
}

/**
 * One page of threads on a wall, newest first. `pivot` (from the first page)
 * keeps later pages stable while new threads arrive.
 * Throws ApiError('disabled') when the wiki has no message walls.
 */
export async function getWallThreads(
	mw: MW,
	ownerId: number,
	page = 0,
	pivot?: string,
	limit = 20
): Promise<{ threads: WallThreadSummary[]; hasMore: boolean; pivot?: string }> {
	let d: any;
	try {
		d = await mw.nirvana(CTRL, 'getThreads', { wallOwnerId: ownerId, page: page || undefined, limit, pivot });
	} catch (e) {
		// A wall nobody has posted on yet.
		if (isMissingWall(e)) return { threads: [], hasMore: false };
		throw e;
	}
	const threads = (d?._embedded?.threads ?? []).map(
		(t: any): WallThreadSummary => ({
			id: String(t.id),
			title: String(t.title ?? ''),
			author: mapAuthor(t.createdBy),
			created: epochIso(t.creationDate),
			modified: t.modificationDate ? epochIso(t.modificationDate) : undefined,
			replies: Number(t.postCount ?? 0),
			excerpt: String(t.rawContent ?? '').slice(0, 240),
			locked: !!t.isLocked
		})
	);
	return {
		threads,
		hasMore: !!d?._links?.next,
		pivot: pivotOf(d?._links?.first?.[0]?.href) ?? pivot
	};
}

function mapWallPost(p: any, mw: MW): WallPost {
	return {
		id: String(p.id),
		author: mapAuthor(p.createdBy),
		created: epochIso(p.creationDate),
		edited: !!p.modificationDate,
		html: renderModel(p.jsonModel, p._embedded?.attachments?.[0], mw.wiki, mw.origin, p.rawContent ?? undefined),
		upvotes: Number(p.upvoteCount ?? 0)
	};
}

/** A thread with its replies (oldest first). Returns null when it doesn't exist. */
export async function getWallThread(mw: MW, ownerId: number, threadId: string): Promise<WallThread | null> {
	const replies: any[] = [];
	let first: any;
	let head: any;
	let pivot: string | undefined;
	let truncated = false;
	// Replies come newest first, 100 at a time; follow the "next" pivot a few times.
	for (let i = 0; i < 5; i++) {
		let d: any;
		try {
			d = await mw.nirvana(CTRL, 'getThread', {
				wallOwnerId: ownerId,
				threadId,
				responseGroup: 'full',
				limit: 100,
				pivot
			});
		} catch (e) {
			if (e instanceof ApiError && e.code === 'nirvana') return null;
			throw e;
		}
		head ??= d;
		first ??= d?._embedded?.firstPost?.[0];
		replies.push(...(d?._embedded?.['doc:posts'] ?? []));
		pivot = pivotOf(d?._links?.next?.[0]?.href);
		if (!pivot) break;
		if (i === 4) truncated = true;
	}
	if (!head || !first) return null;
	const seen = new Set<string>();
	const unique = replies.filter((p) => {
		const id = String(p.id);
		if (seen.has(id) || p.isDeleted) return false;
		seen.add(id);
		return true;
	});
	unique.sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0));
	return {
		id: String(head.id),
		title: String(head.title ?? ''),
		locked: !!head.isLocked,
		first: mapWallPost(first, mw),
		replies: unique.map((p) => mapWallPost(p, mw)),
		truncated
	};
}

/** Start a thread; returns the new thread's id when Fandom tells us. */
export async function createWallThread(
	mw: MW,
	ownerId: number,
	title: string,
	text: string
): Promise<string | undefined> {
	const token = await writeToken(mw);
	const d = await mw.nirvana(CTRL, 'createThread', {}, {
		form: {
			token,
			wallOwnerId: ownerId,
			title,
			rawContent: text,
			jsonModel: textToModel(text),
			attachments: EMPTY_ATTACHMENTS
		}
	});
	const id = d?.id ?? d?.threadId;
	return id ? String(id) : undefined;
}

export async function createWallReply(mw: MW, ownerId: number, threadId: string, text: string) {
	const token = await writeToken(mw);
	return mw.nirvana(CTRL, 'createReply', {}, {
		form: {
			token,
			wallOwnerId: ownerId,
			threadId,
			rawContent: text,
			jsonModel: textToModel(text),
			attachments: EMPTY_ATTACHMENTS
		}
	});
}

/** The user's "Message Wall Greeting" page, rendered, if the wiki has one for them. */
export async function wallGreeting(mw: MW, name: string, namespaces: Record<number, string>): Promise<string | undefined> {
	const ns = namespaces[1202];
	if (!ns) return undefined;
	try {
		const d = await mw.get({ action: 'parse', page: `${ns}:${name}`, prop: 'text', disableeditsection: true });
		const html = d.parse?.text as string | undefined;
		return html?.trim() ? rewriteHtml(html, mw.wiki, mw.origin) : undefined;
	} catch {
		return undefined;
	}
}
