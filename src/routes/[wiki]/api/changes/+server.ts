import { error, json } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import type { RequestHandler } from './$types';

/** Diff of the text in the editor against the current revision. */
export const POST: RequestHandler = async ({ params, request }) => {
	const { baserevid, text, section } = await request.json();
	if (typeof text !== 'string') error(400, 'text required');
	const mw = new MW(params.wiki);
	try {
		if (!baserevid) return json({ created: true });
		const d = await mw.post({
			action: 'compare',
			fromrev: baserevid,
			torev: baserevid,
			toslots: 'main',
			'totext-main': text,
			'tocontentmodel-main': 'wikitext',
			'tosection-main': section || undefined,
			prop: 'diff'
		});
		return json({ body: d.compare.body ?? '' });
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info }, { status: 502 });
		throw e;
	}
};
