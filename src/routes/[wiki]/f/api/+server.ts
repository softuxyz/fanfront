import { error, json } from '@sveltejs/kit';
import { MW } from '#lib/server/mw.ts';
import {
	castPollVote,
	classify,
	getThread,
	isId,
	report,
	vote,
	writeError,
	writer
} from '#lib/server/discussions.ts';
import type { RequestHandler } from './$types';

/** Older replies of a thread: GET ?thread=ID&pivot=POSTID */
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const thread = url.searchParams.get('thread');
	const pivot = url.searchParams.get('pivot');
	if (!isId(thread) || !isId(pivot)) error(400, 'thread and pivot are required');
	try {
		const d = await getThread(new MW(params.wiki, locals.session), thread, { pivot });
		return json({ replies: d.replies, older: d.older });
	} catch (e) {
		const c = classify(e);
		return json({ error: c.message }, { status: c.kind === 'notfound' || c.kind === 'disabled' ? 404 : 502 });
	}
};

/** Small interactive writes: { action: 'upvote' | 'report' | 'poll', ... } */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	let b: any;
	try {
		b = await request.json();
	} catch {
		error(400, 'Expected JSON');
	}
	try {
		switch (b?.action) {
			case 'upvote': {
				if (!isId(b.postId)) break;
				await vote(await writer(params.wiki, locals.session), b.postId, !!b.up);
				return json({ ok: true });
			}
			case 'report': {
				if (!isId(b.postId)) break;
				await report(await writer(params.wiki, locals.session), b.postId);
				return json({ ok: true });
			}
			case 'poll': {
				const pollId = Number(b.pollId);
				const answerId = Number(b.answerId);
				if (!Number.isSafeInteger(pollId) || !Number.isSafeInteger(answerId)) break;
				await castPollVote(await writer(params.wiki, locals.session), pollId, answerId);
				return json({ ok: true });
			}
		}
	} catch (e) {
		const w = writeError(e);
		return json({ error: w.message }, { status: w.status });
	}
	return json({ error: 'Bad request' }, { status: 400 });
};
