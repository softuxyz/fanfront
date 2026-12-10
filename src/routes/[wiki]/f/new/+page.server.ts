import { fail, redirect } from '@sveltejs/kit';
import { MW } from '#lib/server/mw.ts';
import { createThread, getForums, isId, loadError, writeError, writer } from '#lib/server/discussions.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	try {
		const { siteId, forums } = await getForums(new MW(params.wiki, locals.session));
		const wanted = url.searchParams.get('forum');
		const usable = forums.filter((f) => f.allowsThreads);
		return {
			siteId,
			forums: usable,
			forumId: usable.find((f) => f.id === wanted)?.id ?? usable[0]?.id
		};
	} catch (e) {
		loadError(e);
	}
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = String(f.get('title') ?? '').trim();
		const text = String(f.get('text') ?? '');
		const forumId = String(f.get('forumId') ?? '');
		const siteId = String(f.get('siteId') ?? '');
		const keep = { title, text, forumId };
		if (!title) return fail(400, { ...keep, error: 'Give your post a title.' });
		if (!text.trim()) return fail(400, { ...keep, error: 'Write something in the body.' });
		if (!isId(forumId) || !isId(siteId)) return fail(400, { ...keep, error: 'Pick a category.' });

		let id: string;
		try {
			const mw = await writer(params.wiki, locals.session);
			id = await createThread(mw, { siteId, forumId, title, text });
		} catch (e) {
			const w = writeError(e);
			return fail(w.status, { ...keep, error: w.message });
		}
		redirect(303, isId(id) ? `/${params.wiki}/f/p/${id}` : `/${params.wiki}/f?sort=latest&forum=${forumId}`);
	}
};
