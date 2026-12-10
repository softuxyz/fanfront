import { redirect } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import { pageUrl } from '#lib/wiki.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	let title!: string;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'random',
			rnnamespace: 0,
			rnlimit: 1
		});
		title = d.query.random[0].title;
	} catch (e) {
		rethrow(e);
	}
	redirect(303, pageUrl(params.wiki, title));
};
