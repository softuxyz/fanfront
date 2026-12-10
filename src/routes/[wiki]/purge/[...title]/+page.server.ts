import { fail, redirect } from '@sveltejs/kit';
import { MW } from '#lib/server/mw.ts';
import { friendlyError } from '#lib/server/pagetools.ts';
import { pageUrl, pathToTitle } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	return { title: pathToTitle(params.title) };
};

export const actions: Actions = {
	/** action=purge: make Fandom re-render the page (e.g. after a template changed). */
	default: async ({ params, locals }) => {
		const title = pathToTitle(params.title);
		const mw = new MW(params.wiki, locals.session);
		let d;
		try {
			d = await mw.post({ action: 'purge', titles: title, redirects: true });
		} catch (e) {
			return fail(400, { error: friendlyError(e) });
		}
		const p = d.purge?.[0];
		if (p?.missing) return fail(404, { error: "This page doesn't exist." });
		if (p && !p.purged) return fail(400, { error: 'Fandom did not purge the page. Try again in a minute.' });
		redirect(303, pageUrl(params.wiki, p?.title ?? title));
	}
};
