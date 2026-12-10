// Fandom article comments (wikia.php?controller=ArticleComments) and the
// shared "jsonModel" rich-text format used by comments and message walls.

import { ApiError, MW } from '#lib/server/mw.ts';
import { rewriteHtml } from '#lib/server/rewrite.ts';
import { titleToPath } from '#lib/wiki.ts';
import type { Author, CommentThread, CommentsPage, Post } from '#lib/components/comments/types.ts';

export type { Author, Post, CommentThread, CommentsPage } from '#lib/components/comments/types.ts';

// --- jsonModel ---------------------------------------------------------------

interface Attachments {
	contentImages?: { position?: number; url: string; width?: number; height?: number }[];
	openGraphs?: { url: string; title?: string; siteName?: string; imageUrl?: string; description?: string }[];
}

interface Node {
	type?: string;
	text?: string;
	attrs?: Record<string, any>;
	marks?: { type: string; attrs?: Record<string, any> }[];
	content?: Node[];
}

const esc = (s: unknown) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');

const safeUrl = (u: unknown): string | undefined =>
	typeof u === 'string' && /^https?:\/\//i.test(u) ? u : undefined;

export function parseModel(jsonModel: unknown): Node | undefined {
	if (typeof jsonModel !== 'string' || !jsonModel) return undefined;
	try {
		const n = JSON.parse(jsonModel);
		return n && typeof n === 'object' ? n : undefined;
	} catch {
		return undefined;
	}
}

function renderNodes(nodes: Node[] | undefined, ctx: { origin: string; att: Attachments }): string {
	return (nodes ?? []).map((n) => renderNode(n, ctx)).join('');
}

function renderText(n: Node, ctx: { origin: string }): string {
	let out = esc(n.text);
	for (const m of n.marks ?? []) {
		switch (m.type) {
			case 'strong':
				out = `<strong>${out}</strong>`;
				break;
			case 'em':
				out = `<em>${out}</em>`;
				break;
			case 'code':
				out = `<code>${out}</code>`;
				break;
			case 'strike':
				out = `<s>${out}</s>`;
				break;
			case 'link': {
				const href = safeUrl(m.attrs?.href);
				if (href) out = `<a href="${esc(href)}">${out}</a>`;
				break;
			}
			case 'mention': {
				const name = m.attrs?.userName;
				if (typeof name === 'string' && name) {
					out = `<a class="mention" href="${esc(ctx.origin + '/wiki/User:' + titleToPath(name))}">${out}</a>`;
				}
				break;
			}
		}
	}
	return out;
}

function renderNode(n: Node, ctx: { origin: string; att: Attachments }): string {
	const inner = () => renderNodes(n.content, ctx);
	switch (n.type) {
		case 'doc':
			return inner();
		case 'paragraph':
			return n.content?.length ? `<p>${inner()}</p>` : '';
		case 'text':
			return renderText(n, ctx);
		case 'hardBreak':
		case 'hard_break':
			return '<br>';
		case 'bulletList':
		case 'bullet_list':
			return `<ul>${inner()}</ul>`;
		case 'orderedList':
		case 'ordered_list':
			return `<ol>${inner()}</ol>`;
		case 'listItem':
		case 'list_item':
			return `<li>${inner()}</li>`;
		case 'heading':
			return `<h4>${inner()}</h4>`;
		case 'blockquote':
			return `<blockquote>${inner()}</blockquote>`;
		case 'codeBlock':
		case 'code_block':
			return `<pre><code>${inner()}</code></pre>`;
		case 'horizontalRule':
		case 'horizontal_rule':
			return '<hr>';
		case 'image': {
			const imgs = ctx.att.contentImages ?? [];
			const id = Number(n.attrs?.id ?? 0);
			const img = imgs.find((i) => i.position === id) ?? imgs[id];
			const src = safeUrl(img?.url);
			if (!src) return '';
			const dims = img?.width && img?.height ? ` width="${Number(img.width)}" height="${Number(img.height)}"` : '';
			return `<p class="c-img"><a href="${esc(src)}"><img src="${esc(src)}"${dims} alt=""></a></p>`;
		}
		case 'openGraph': {
			const url = safeUrl(n.attrs?.url);
			if (!url) return '';
			const ogs = ctx.att.openGraphs ?? [];
			const og = ogs.find((o) => o.url === url) ?? ogs[Number(n.attrs?.id ?? 0)];
			if (!og) return `<p><a href="${esc(url)}">${esc(url)}</a></p>`;
			const thumb = safeUrl(og.imageUrl);
			return (
				`<p class="c-og"><a href="${esc(url)}">` +
				(thumb ? `<img src="${esc(thumb)}" alt="">` : '') +
				`<span><strong>${esc(og.title || url)}</strong>` +
				(og.siteName ? `<small>${esc(og.siteName)}</small>` : '') +
				`</span></a></p>`
			);
		}
		default:
			return inner();
	}
}

/** Render a jsonModel body to safe HTML with links pointing at our routes. */
export function renderModel(
	jsonModel: unknown,
	attachments: Attachments | undefined,
	wiki: string,
	origin: string,
	fallbackText?: string
): string {
	const doc = parseModel(jsonModel);
	let html = doc ? renderNode(doc, { origin, att: attachments ?? {} }) : '';
	if (!html && fallbackText) {
		html = fallbackText
			.split(/\n+/)
			.map((p) => `<p>${esc(p)}</p>`)
			.join('');
	}
	return rewriteHtml(html, wiki, origin);
}

/** Plain text of a jsonModel, one paragraph per line. */
export function modelToText(jsonModel: unknown): string {
	const doc = parseModel(jsonModel);
	if (!doc) return '';
	const lines: string[] = [];
	const inline = (n: Node): string =>
		n.type === 'text' ? (n.text ?? '') : n.type === 'hardBreak' ? '\n' : (n.content ?? []).map(inline).join('');
	const block = (n: Node, prefix = '') => {
		if (n.type === 'paragraph' || n.type === 'heading') lines.push(prefix + inline(n));
		else if (n.type === 'listItem') (n.content ?? []).forEach((c, i) => block(c, i === 0 ? '- ' : '  '));
		else (n.content ?? []).forEach((c) => block(c, prefix));
	};
	block(doc);
	return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Does the body hold anything a plain-text edit would drop? */
function isRich(jsonModel: unknown): boolean {
	const doc = parseModel(jsonModel);
	let rich = false;
	const walk = (n: Node) => {
		if (n.type && !['doc', 'paragraph', 'text', 'hardBreak'].includes(n.type)) rich = true;
		for (const m of n.marks ?? []) if (m.type !== 'link') rich = true;
		(n.content ?? []).forEach(walk);
	};
	if (doc) walk(doc);
	return rich;
}

const URL_RE = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]'}]/g;

/** Turn what the user typed into a jsonModel document (paragraphs + autolinks). */
export function textToModel(text: string): string {
	const paragraphs = text
		.replace(/\r\n?/g, '\n')
		.trim()
		.split('\n')
		.map((line) => {
			const content: Node[] = [];
			let last = 0;
			for (const m of line.matchAll(URL_RE)) {
				if (m.index! > last) content.push({ type: 'text', text: line.slice(last, m.index) });
				content.push({ type: 'text', text: m[0], marks: [{ type: 'link', attrs: { href: m[0], title: null } }] });
				last = m.index! + m[0].length;
			}
			if (last < line.length) content.push({ type: 'text', text: line.slice(last) });
			return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
		});
	return JSON.stringify({ type: 'doc', content: paragraphs });
}

export const EMPTY_ATTACHMENTS = JSON.stringify({ contentImages: [], openGraphs: [], atMentions: [] });

export function epochIso(d: any): string {
	const s = Number(d?.epochSecond ?? 0);
	return new Date(s * 1000).toISOString();
}

export function mapAuthor(u: any): Author {
	return {
		id: String(u?.id ?? ''),
		name: String(u?.name ?? 'Unknown'),
		avatar: safeUrl(u?.avatarUrl)
	};
}

// --- Article comments --------------------------------------------------------

const CTRL = 'ArticleComments';

function mapPost(p: any, mw: MW): Post {
	return {
		id: String(p.id),
		author: mapAuthor(p.createdBy),
		created: epochIso(p.creationDate),
		editedBy: p.lastEditedBy?.name ? String(p.lastEditedBy.name) : undefined,
		html: renderModel(p.jsonModel, p.attachments, mw.wiki, mw.origin, p.renderedContent ?? undefined),
		text: modelToText(p.jsonModel),
		rich:
			isRich(p.jsonModel) ||
			!!p.attachments?.contentImages?.length ||
			!!p.attachments?.openGraphs?.length,
		upvotes: Number(p.upvoteCount ?? 0),
		upvoted: !!p.userData?.hasUpvoted,
		canEdit: !!p.userData?.permissions?.canEdit,
		canDelete: !!p.userData?.permissions?.canDelete
	};
}

function mapThread(t: any, mw: MW): CommentThread {
	return {
		id: String(t.id),
		first: mapPost(t.firstPost, mw),
		replies: (t.posts ?? []).map((p: any) => mapPost(p, mw))
	};
}

/** One page (20 threads, newest first) of comments. Throws ApiError('disabled') on wikis without comments. */
export async function getComments(mw: MW, title: string, namespace: number, page = 0): Promise<CommentsPage> {
	const d = await mw.nirvana(CTRL, 'getComments', {
		title,
		namespace,
		hideDeleted: true,
		page: page || undefined
	});
	return {
		threads: (d?.threads ?? []).map((t: any) => mapThread(t, mw)),
		total: Number(d?.totalCount ?? 0),
		hasMore: !!d?.links?.next,
		readOnly: !!d?.readOnlyMode
	};
}

export async function getCommentThread(
	mw: MW,
	title: string,
	namespace: number,
	threadId: string
): Promise<CommentThread | null> {
	try {
		const d = await mw.nirvana(CTRL, 'getThread', { title, namespace, threadId, hideDeleted: true });
		return d?.thread?.firstPost ? mapThread(d.thread, mw) : null;
	} catch (e) {
		if (e instanceof ApiError && e.code === 'nirvana') return null;
		throw e;
	}
}

/** Fetch a csrf token for a logged-in session; throws when the user isn't logged in. */
export async function writeToken(mw: MW): Promise<string> {
	if (!mw.session?.creds) throw new ApiError('notloggedin', 'You need to log in to do that.');
	await mw.ensureLogin();
	const token = await mw.token('csrf');
	if (!token || token === '+\\') throw new ApiError('notloggedin', 'Your Fandom login expired. Log in again.');
	return token;
}

export async function postComment(mw: MW, title: string, namespace: number, text: string) {
	const token = await writeToken(mw);
	return mw.nirvana(CTRL, 'postNewCommentThread', {}, {
		form: { title, namespace, token, jsonModel: textToModel(text), attachments: EMPTY_ATTACHMENTS }
	});
}

export async function replyComment(mw: MW, title: string, namespace: number, threadId: string, text: string) {
	const token = await writeToken(mw);
	return mw.nirvana(CTRL, 'postNewCommentReply', {}, {
		form: { title, namespace, threadId, token, jsonModel: textToModel(text), attachments: EMPTY_ATTACHMENTS }
	});
}

export async function editComment(mw: MW, title: string, namespace: number, postId: string, text: string) {
	const token = await writeToken(mw);
	return mw.nirvana(CTRL, 'editComment', {}, {
		form: { title, namespace, postId, token, jsonModel: textToModel(text), attachments: EMPTY_ATTACHMENTS }
	});
}

export async function deleteComment(mw: MW, title: string, namespace: number, postId: string) {
	const token = await writeToken(mw);
	return mw.nirvana(CTRL, 'deletePost', {}, { form: { title, namespace, postId, token } });
}

/** Upvote (or take back the upvote on) a comment. */
export async function voteComment(mw: MW, postId: string, up: boolean) {
	const token = await writeToken(mw);
	return mw.nirvana('DiscussionVote', up ? 'upVotePost' : 'downVotePost', {}, { form: { postId, token } });
}
