import { error, fail, redirect } from '@sveltejs/kit';
import { MW } from '#lib/server/mw.ts';
import {
	createReply,
	deletePost,
	editPost,
	getThread,
	isId,
	loadError,
	writeError,
	writer
} from '#lib/server/discussions.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	if (!isId(params.threadId)) error(404, 'Not a valid thread id');
	const pivot = url.searchParams.get('pivot');
	try {
		const d = await getThread(new MW(params.wiki, locals.session), params.threadId, {
			pivot: isId(pivot) ? pivot : undefined
		});
		return { ...d, pivot: isId(pivot) ? pivot : undefined };
	} catch (e) {
		loadError(e);
	}
};

function str(f: FormData, k: string): string {
	return String(f.get(k) ?? '');
}

export const actions: Actions = {
	reply: async ({ request, params, locals }) => {
		const f = await request.formData();
		const text = str(f, 'text');
		const siteId = str(f, 'siteId');
		if (!text.trim()) return fail(400, { replyText: text, error: 'Write something first.' });
		if (!isId(siteId)) return fail(400, { replyText: text, error: 'Missing site id; reload the page.' });
		try {
			const mw = await writer(params.wiki, locals.session);
			await createReply(mw, { siteId, threadId: params.threadId, text });
		} catch (e) {
			const w = writeError(e);
			return fail(w.status, { replyText: text, error: w.message });
		}
		return { replied: true };
	},

	edit: async ({ request, params, locals }) => {
		const f = await request.formData();
		const postId = str(f, 'postId');
		const siteId = str(f, 'siteId');
		const text = str(f, 'text');
		const first = f.get('first') === '1';
		const title = first ? str(f, 'title').trim() : undefined;
		let contentImages: unknown[] = [];
		try {
			const c = JSON.parse(str(f, 'contentImages') || '[]');
			if (Array.isArray(c)) contentImages = c;
		} catch {}
		if (!isId(postId) || !isId(siteId)) return fail(400, { error: 'Bad request.' });
		if (!text.trim() || (first && !title)) return fail(400, { error: 'The post (and title) cannot be empty.' });
		try {
			const mw = await writer(params.wiki, locals.session);
			await editPost(mw, { siteId, threadId: params.threadId, postId, title, text, contentImages });
		} catch (e) {
			const w = writeError(e);
			return fail(w.status, { error: w.message });
		}
		return { edited: postId };
	},

	delete: async ({ request, params, locals }) => {
		const f = await request.formData();
		const postId = str(f, 'postId');
		const whole = f.get('whole') === '1';
		if (!isId(postId)) return fail(400, { error: 'Bad request.' });
		try {
			const mw = await writer(params.wiki, locals.session);
			await deletePost(mw, { postId, threadId: whole ? params.threadId : undefined });
		} catch (e) {
			const w = writeError(e);
			return fail(w.status, { error: w.message });
		}
		if (whole) redirect(303, `/${params.wiki}/f`);
		return { deleted: postId };
	}
};
