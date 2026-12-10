import { error, json } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import {
	deleteComment,
	editComment,
	getComments,
	getCommentThread,
	postComment,
	replyComment,
	voteComment
} from '#lib/server/comments.ts';
import type { RequestHandler } from './$types';

function fail(e: unknown) {
	if (e instanceof ApiError) {
		const status = e.code === 'notloggedin' ? 401 : e.code === 'permissiondenied' ? 403 : 502;
		return json({ error: e.info, code: e.code }, { status });
	}
	throw e;
}

/** GET ?title=X[&page=N][&thread=ID] → a page of comments (or one thread). */
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const title = url.searchParams.get('title');
	if (!title) error(400, 'title required');
	const namespace = Number(url.searchParams.get('namespace') ?? 0) || 0;
	const mw = new MW(params.wiki, locals.session);
	try {
		const threadId = url.searchParams.get('thread');
		if (threadId) {
			return json({ thread: await getCommentThread(mw, title, namespace, threadId) });
		}
		const page = Math.max(0, Number(url.searchParams.get('page') ?? 0) || 0);
		return json(await getComments(mw, title, namespace, page));
	} catch (e) {
		if (e instanceof ApiError && e.code === 'disabled') return json({ disabled: true });
		return fail(e);
	}
};

/**
 * POST { action, title, namespace?, threadId?, postId?, text? }
 *   action: post | reply | edit | delete | upvote | unvote
 * Writes, then answers with the fresh state of what changed:
 *   post → { page } (first page), reply/edit/delete → { thread } (null if gone), votes → { ok }.
 */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const b = await request.json().catch(() => null);
	if (!b || typeof b.title !== 'string' || typeof b.action !== 'string') error(400, 'Bad request');
	const title: string = b.title;
	const ns = Number(b.namespace ?? 0) || 0;
	const text = typeof b.text === 'string' ? b.text.trim() : '';
	const id = (v: unknown) => (typeof v === 'string' && /^\d+$/.test(v) ? v : error(400, 'Bad id'));
	const mw = new MW(params.wiki, locals.session);

	try {
		switch (b.action) {
			case 'post': {
				if (!text) error(400, 'Write something first.');
				await postComment(mw, title, ns, text);
				return json({ page: await getComments(mw, title, ns, 0) });
			}
			case 'reply': {
				if (!text) error(400, 'Write something first.');
				const threadId = id(b.threadId);
				await replyComment(mw, title, ns, threadId, text);
				return json({ thread: await getCommentThread(mw, title, ns, threadId) });
			}
			case 'edit': {
				if (!text) error(400, 'Write something first.');
				await editComment(mw, title, ns, id(b.postId), text);
				return json({ thread: await getCommentThread(mw, title, ns, id(b.threadId)) });
			}
			case 'delete': {
				await deleteComment(mw, title, ns, id(b.postId));
				return json({ thread: await getCommentThread(mw, title, ns, id(b.threadId)) });
			}
			case 'upvote':
			case 'unvote':
				await voteComment(mw, id(b.postId), b.action === 'upvote');
				return json({ ok: true });
			default:
				error(400, 'Unknown action');
		}
	} catch (e) {
		return fail(e);
	}
};
