import { error, json } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import { rewriteHtml } from '#lib/server/rewrite.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ params, request, locals }) => {
	const { title, text } = await request.json();
	if (typeof title !== 'string' || typeof text !== 'string') error(400, 'title and text required');
	const mw = new MW(params.wiki, locals.session);
	try {
		const d = await mw.post({
			action: 'parse',
			title,
			text,
			pst: true,
			preview: true,
			disableeditsection: true,
			contentmodel: 'wikitext',
			prop: 'text'
		});
		return json({ html: rewriteHtml(d.parse.text, params.wiki, mw.origin) });
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info }, { status: 502 });
		throw e;
	}
};
