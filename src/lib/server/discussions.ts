// Fandom Discussions (the forum-style /f section), through wikia.php's
// Discussion* Nirvana controllers. Reads work anonymously; writes use the
// session's Fandom login cookies.
import { error } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import type { Session } from '#lib/server/session.ts';
import type {
	DContent,
	DForum,
	DImage,
	DOpenGraph,
	DPoll,
	DPost,
	DThread,
	DUser,
	RichNode
} from '#lib/components/discussions/types.ts';
import { docToRaw, textToDoc } from '#lib/components/discussions/richtext.ts';

const SOURCE = 'DESKTOP_WEB_FEPO';
const ID = /^\d{1,25}$/;

export const DISABLED_MESSAGE = 'Discussions are not enabled on this wiki.';

export function isId(s: string | null | undefined): s is string {
	return !!s && ID.test(s);
}

// --- errors -----------------------------------------------------------------

export type ErrorKind = 'disabled' | 'login' | 'notfound' | 'other';

export function classify(e: unknown): { kind: ErrorKind; message: string } {
	if (e instanceof ApiError) {
		// Wikis without Discussions answer NotFoundException / ControllerNotFound
		// with no details; a missing thread has a "… not found …" title instead.
		if (e.code === 'disabled' || /Nirvana\\Exception\\NotFoundException/.test(e.info)) {
			return { kind: 'disabled', message: DISABLED_MESSAGE };
		}
		if (e.code === 'nowiki') return { kind: 'notfound', message: e.info };
		if (/not found/i.test(e.info)) return { kind: 'notfound', message: e.info };
		if (e.code === 'permissiondenied') {
			return {
				kind: 'login',
				message:
					'Fandom refused this. Log in (or log in again; the session may have expired), or your account may not be allowed to do this here.'
			};
		}
		return { kind: 'other', message: e.info };
	}
	return { kind: 'other', message: (e as Error)?.message ?? String(e) };
}

/** Turn a failure during a load into an HTTP error the /f error page understands. */
export function loadError(e: unknown): never {
	const c = classify(e);
	if (c.kind === 'disabled') error(404, DISABLED_MESSAGE);
	if (c.kind === 'notfound') error(404, c.message);
	if (c.kind === 'login') error(403, c.message);
	if (e instanceof ApiError) error(502, c.message);
	throw e;
}

// --- normalising API objects ---------------------------------------------------

function user(u: any): DUser {
	return { id: String(u?.id ?? '0'), name: String(u?.name ?? 'Unknown'), avatar: u?.avatarUrl ?? undefined };
}

function epoch(d: any): number {
	return Number(d?.epochSecond ?? 0);
}

function images(list: any[] | undefined): DImage[] {
	return (list ?? [])
		.filter((i) => typeof i?.url === 'string' && i.url.startsWith('https://'))
		.map((i) => ({
			id: i.id,
			url: i.url,
			width: i.width ?? undefined,
			height: i.height ?? undefined,
			mediaType: i.mediaType ?? undefined,
			position: i.position ?? 0
		}))
		.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

function openGraphs(list: any[] | undefined): DOpenGraph[] {
	return (list ?? [])
		.filter((o) => typeof o?.url === 'string')
		.map((o) => ({
			url: o.originalUrl || o.url,
			title: o.title ?? undefined,
			description: o.description ?? undefined,
			image: typeof o.imageUrl === 'string' && o.imageUrl.startsWith('https://') ? o.imageUrl : undefined,
			siteName: o.siteName || undefined
		}));
}

function poll(p: any): DPoll | undefined {
	if (!p || !Array.isArray(p.answers)) return undefined;
	return {
		id: Number(p.id),
		question: String(p.question ?? ''),
		answers: p.answers
			.slice()
			.sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))
			.map((a: any) => ({
				id: Number(a.id),
				text: String(a.text ?? ''),
				votes: Number(a.votes ?? 0),
				image: a.image?.url ?? undefined
			})),
		totalVotes: Number(p.totalVotes ?? 0),
		userVotes: Array.isArray(p.userVotes) ? p.userVotes.map(Number) : null
	};
}

function parseDoc(json: unknown): RichNode | null {
	if (typeof json !== 'string' || !json) return null;
	try {
		const d = JSON.parse(json);
		return d && typeof d === 'object' && d.type === 'doc' ? d : null;
	} catch {
		return null;
	}
}

function content(o: any, emb: any): DContent {
	const att = emb?.attachments?.[0] ?? {};
	return {
		doc: parseDoc(o.jsonModel),
		raw: String(o.rawContent ?? ''),
		images: images(att.contentImages?.length ? att.contentImages : emb?.contentImages),
		openGraphs: openGraphs(att.openGraphs?.length ? att.openGraphs : emb?.openGraph)
	};
}

function excerpt(raw: string, max = 280): string {
	const flat = raw.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
	return flat.length > max ? flat.slice(0, max).replace(/\s+\S*$/, '') + '…' : flat;
}

function thread(t: any): DThread {
	const emb = t._embedded ?? {};
	const ud = emb.userData?.[0] ?? {};
	const first = emb.firstPost?.[0];
	const c = content(t, emb);
	return {
		id: String(t.id),
		title: String(t.title ?? ''),
		forumId: String(t.forumId ?? ''),
		forumName: String(t.forumName ?? ''),
		author: user(t.createdBy),
		created: epoch(t.creationDate),
		replies: Number(t.postCount ?? 0),
		upvotes: Number(t.upvoteCount ?? first?.upvoteCount ?? 0),
		hasUpvoted: !!ud.hasUpvoted,
		hasReported: !!ud.hasReported,
		firstPostId: String(t.firstPostId ?? first?.id ?? ''),
		isLocked: !!t.isLocked,
		isDeleted: !!t.isDeleted,
		funnel: String(t.funnel ?? 'TEXT'),
		poll: poll(t.poll ?? emb.attachments?.[0]?.polls?.[0]),
		content: c,
		excerpt: excerpt(c.raw),
		tags: (t.tags ?? []).map((x: any) => ({ title: String(x.articleTitle ?? '') })).filter((x: any) => x.title)
	};
}

function post(p: any): DPost {
	const emb = p._embedded ?? {};
	const ud = emb.userData?.[0] ?? {};
	const att = emb.attachments?.[0] ?? {};
	const created = epoch(p.creationDate);
	const modified = epoch(p.modificationDate);
	return {
		id: String(p.id),
		threadId: String(p.threadId ?? ''),
		author: user(p.createdBy),
		created,
		edited: p.lastEditedBy && modified - created > 60 ? modified : undefined,
		upvotes: Number(p.upvoteCount ?? 0),
		hasUpvoted: !!ud.hasUpvoted,
		hasReported: !!ud.hasReported,
		position: Number(p.position ?? 0),
		isReply: p.isReply ?? Number(p.position ?? 0) > 1,
		isDeleted: !!p.isDeleted,
		isLocked: !!p.isLocked,
		content: content(p, emb),
		attachments: {
			contentImages: att.contentImages ?? [],
			openGraphs: att.openGraphs ?? [],
			atMentions: att.atMentions ?? []
		},
		threadTitle: emb.thread?.[0]?.title ?? undefined,
		forumName: p.forumName ?? undefined
	};
}

/** Pull pivot/page out of one of the API's HAL `_links` hrefs. */
function cursor(href: string | undefined): { pivot?: string; page?: number } | undefined {
	if (!href) return undefined;
	try {
		const u = new URL(href);
		return {
			pivot: u.searchParams.get('pivot') ?? undefined,
			page: u.searchParams.has('page') ? Number(u.searchParams.get('page')) : undefined
		};
	} catch {
		return undefined;
	}
}

// --- reads -----------------------------------------------------------------------

export async function getForums(mw: MW): Promise<{ siteId: string; forums: DForum[] }> {
	const d = await mw.nirvana('DiscussionForum', 'getForums');
	const out: DForum[] = [];
	const walk = (f: any) => {
		for (const c of f?._embedded?.['doc:forum'] ?? []) {
			if (!c.isDeleted) {
				out.push({
					id: String(c.id),
					name: String(c.name ?? ''),
					description: c.description ?? undefined,
					threadCount: Number(c.threadCount ?? 0),
					allowsThreads: c.allowsThreads !== false
				});
			}
			walk(c);
		}
	};
	walk(d);
	return { siteId: String(d.siteId ?? ''), forums: out };
}

export interface FeedOptions {
	sort: 'latest' | 'trending';
	forumId?: string;
	pivot?: string;
	page?: number;
	limit?: number;
}

export async function getFeed(mw: MW, o: FeedOptions) {
	const d = await mw.nirvana('DiscussionThread', 'getThreads', {
		sortKey: o.sort === 'trending' ? 'trending' : 'creation_date',
		sortDirection: 'descending',
		forumId: o.forumId,
		pivot: o.pivot,
		page: o.page,
		limit: o.limit ?? 20,
		viewableOnly: true
	});
	const threads: DThread[] = (d._embedded?.threads ?? []).map(thread);
	const next = cursor(d._links?.next?.[0]?.href);
	return {
		siteId: String(d.siteId ?? ''),
		threadCount: Number(d.threadCount ?? 0),
		readOnly: !!d.readOnlyMode,
		threads,
		next: threads.length ? next : undefined
	};
}

export async function getThread(mw: MW, id: string, opts: { pivot?: string; limit?: number } = {}) {
	const d = await mw.nirvana('DiscussionThread', 'getThread', {
		threadId: id,
		responseGroup: 'full',
		sortDirection: 'descending',
		limit: opts.limit ?? 20,
		pivot: opts.pivot,
		viewableOnly: true
	});
	const t = thread(d);
	const first = d._embedded?.firstPost?.[0];
	// The first post carries the edit metadata; the thread carries the content.
	const firstPost: DPost = first
		? { ...post(first), content: t.content, upvotes: Math.max(t.upvotes, Number(first.upvoteCount ?? 0)) }
		: { ...post(d), id: t.firstPostId, content: t.content };
	if (first) firstPost.hasUpvoted ||= t.hasUpvoted;
	// Newest first from the API; show oldest first like a conversation.
	const replies: DPost[] = (d._embedded?.['doc:posts'] ?? []).map(post).reverse();
	const next = cursor(d._links?.next?.[0]?.href);
	return {
		siteId: String(d.siteId ?? ''),
		readOnly: !!d.readOnlyMode,
		thread: t,
		firstPost,
		replies,
		/** Pivot for loading the next-older page of replies. */
		older: replies.length && next?.pivot ? next.pivot : undefined
	};
}

export async function getUserPosts(mw: MW, userId: string, page = 0, limit = 20) {
	const d = await mw.nirvana('DiscussionContribution', 'getPosts', {
		userId,
		responseGroup: 'full',
		limit,
		page
	});
	const posts: DPost[] = (d._embedded?.['doc:posts'] ?? []).map(post);
	const info = d._embedded?.contributors?.[0]?.userInfo?.find((u: any) => String(u.id) === userId);
	return {
		user: info ? user(info) : posts[0]?.author,
		postCount: Number(d.postCount ?? 0),
		posts,
		hasNext: !!d._links?.next && posts.length === limit
	};
}

// --- writes ------------------------------------------------------------------------

export class NeedLogin extends Error {
	constructor() {
		super('Log in to take part in Discussions.');
	}
}

/** A client for writes: requires a login and makes sure it is still live. */
export async function writer(wiki: string, session: Session | undefined): Promise<MW> {
	if (!session?.creds) throw new NeedLogin();
	const mw = new MW(wiki, session);
	await mw.ensureLogin();
	return mw;
}

/** A message to show the user for a failed write. */
export function writeError(e: unknown): { status: number; message: string } {
	if (e instanceof NeedLogin) return { status: 401, message: e.message };
	const c = classify(e);
	if (c.kind === 'login') return { status: 403, message: c.message };
	if (c.kind === 'disabled') return { status: 404, message: DISABLED_MESSAGE };
	if (e instanceof ApiError) return { status: 502, message: c.message };
	throw e;
}

function body(text: string, imageCount: number) {
	const doc = textToDoc(text, imageCount);
	return { doc, jsonModel: JSON.stringify(doc), body: docToRaw(doc) };
}

export async function createThread(
	mw: MW,
	o: { siteId: string; forumId: string; title: string; text: string }
): Promise<string> {
	const b = body(o.text, 0);
	const d = await mw.nirvana(
		'DiscussionThread',
		'create',
		{ forumId: o.forumId },
		{
			json: {
				articleIds: [],
				attachments: { contentImages: [], openGraphs: [], atMentions: [] },
				body: b.body,
				forumId: o.forumId,
				funnel: 'TEXT',
				jsonModel: b.jsonModel,
				siteId: o.siteId,
				source: SOURCE,
				title: o.title
			}
		}
	);
	return String(d?.id ?? d?.threadId ?? '');
}

export async function createReply(mw: MW, o: { siteId: string; threadId: string; text: string }): Promise<string> {
	const b = body(o.text, 0);
	const d = await mw.nirvana('DiscussionPost', 'create', {}, {
		json: {
			attachments: { contentImages: [], openGraphs: [], atMentions: [] },
			body: b.body,
			jsonModel: b.jsonModel,
			siteId: o.siteId,
			source: SOURCE,
			threadId: o.threadId
		}
	});
	return String(d?.id ?? '');
}

export interface EditInput {
	siteId: string;
	threadId: string;
	postId: string;
	/** Set when editing the first post: the thread title. */
	title?: string;
	text: string;
	contentImages: unknown[];
}

export async function editPost(mw: MW, o: EditInput) {
	const b = body(o.text, o.contentImages.length);
	// Keep only the images the edited text still references, renumbering the
	// image nodes to match their new positions.
	const order: number[] = [];
	const walk = (n: RichNode) => {
		if (n.type === 'image' && typeof n.attrs?.id === 'number') {
			let i = order.indexOf(n.attrs.id);
			if (i < 0) i = order.push(n.attrs.id) - 1;
			n.attrs = { ...n.attrs, id: i };
		}
		n.content?.forEach(walk);
	};
	walk(b.doc);
	const contentImages = order.map((old, position) => ({ ...(o.contentImages[old] as object), position }));
	b.jsonModel = JSON.stringify(b.doc);
	const payload = {
		attachments: { contentImages, openGraphs: [], atMentions: [] },
		body: b.body,
		jsonModel: b.jsonModel,
		siteId: o.siteId,
		source: SOURCE,
		threadId: o.threadId
	};
	if (o.title !== undefined) {
		await mw.nirvana('DiscussionThread', 'update', { threadId: o.threadId }, { json: { ...payload, title: o.title } });
	} else {
		await mw.nirvana('DiscussionPost', 'update', { postId: o.postId }, { json: payload });
	}
}

export async function deletePost(mw: MW, o: { postId: string; threadId?: string }) {
	if (o.threadId) {
		await mw.nirvana('DiscussionThread', 'delete', { threadId: o.threadId }, { form: { threadId: o.threadId } });
	} else {
		await mw.nirvana('DiscussionPost', 'delete', { postId: o.postId }, { form: { postId: o.postId } });
	}
}

export async function vote(mw: MW, postId: string, up: boolean) {
	await mw.nirvana('DiscussionVote', up ? 'upVotePost' : 'downVotePost', {}, { form: { postId } });
}

export async function report(mw: MW, postId: string) {
	await mw.nirvana('DiscussionModeration', 'reportPost', { postId }, { form: { postId } });
}

export async function castPollVote(mw: MW, pollId: number, answerId: number) {
	await mw.nirvana('DiscussionPoll', 'castVote', {}, { form: { pollId, 'answerIds[]': answerId } });
}
