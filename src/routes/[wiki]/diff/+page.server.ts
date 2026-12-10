import { error } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const to = Number(url.searchParams.get('to'));
	let from = Number(url.searchParams.get('from')) || undefined;
	if (!to) error(400, 'Missing revision');
	const mw = new MW(params.wiki);

	try {
		const info = await mw.get({
			action: 'query',
			prop: 'revisions',
			revids: to,
			rvprop: 'ids|timestamp|user|comment|size|content',
			rvslots: 'main'
		});
		const page = info.query.pages?.[0];
		const rev = page?.revisions?.[0];
		if (!rev) error(404, 'Revision not found');
		from ??= rev.parentid || undefined;

		const meta = {
			title: page.title as string,
			user: rev.user as string,
			comment: rev.comment as string,
			timestamp: rev.timestamp as string,
			revid: rev.revid as number
		};

		if (!from) {
			// First revision of the page: nothing to compare against.
			return { ...meta, from: undefined, body: undefined, created: rev.slots.main.content as string };
		}

		const d = await mw.get({ action: 'compare', fromrev: from, torev: to, prop: 'diff' });
		return { ...meta, from, body: d.compare.body as string, created: undefined };
	} catch (e) {
		rethrow(e);
	}
};
