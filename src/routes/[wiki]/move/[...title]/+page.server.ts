import { fail, redirect } from '@sveltejs/kit';
import { ApiError, MW, rethrow } from '#lib/server/mw.ts';
import { friendlyError, write } from '#lib/server/pagetools.ts';
import { pageUrl, pathToTitle } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const title = pathToTitle(params.title);
	const mw = new MW(params.wiki, locals.session);
	try {
		const d = await mw.get({ action: 'query', titles: title, prop: 'info', inprop: 'protection|talkid' });
		const page = d.query.pages?.[0];
		if (!page || page.invalid) throw new ApiError('invalidtitle', `“${title}” is not a valid page title.`);
		const subs = page.missing
			? undefined
			: await mw.get({
					action: 'query',
					list: 'allpages',
					apnamespace: page.ns,
					apprefix: page.title.slice(page.title.indexOf(':') + 1 || 0) + '/',
					aplimit: 1
				});
		return {
			title: page.title as string,
			exists: !page.missing,
			hasTalk: !!page.talkid,
			hasSubpages: !!subs?.query.allpages?.length,
			moveProtection: (page.protection ?? []).find((p: any) => p.type === 'move')?.level as string | undefined
		};
	} catch (e) {
		rethrow(e);
	}
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const f = await request.formData();
		const from = pathToTitle(params.title);
		const to = String(f.get('to') ?? '').trim();
		const reason = String(f.get('reason') ?? '');
		const keep = { to, reason };
		if (!to) return fail(400, { ...keep, error: 'Enter the new name.' });
		if (!locals.session?.creds) return fail(401, { ...keep, error: 'You need to log in to move pages.' });

		let d;
		try {
			d = await write(params.wiki, locals.session, {
				action: 'move',
				from,
				to,
				reason,
				movetalk: f.get('movetalk') === 'on',
				movesubpages: f.get('movesubpages') === 'on',
				noredirect: f.get('redirect') !== 'on',
				watchlist: f.get('watch') === 'on' ? 'watch' : 'nochange'
			});
		} catch (e) {
			return fail(400, { ...keep, error: friendlyError(e) });
		}
		const m = d.move;
		if (!m?.to) return fail(400, { ...keep, error: `The page was not moved: ${JSON.stringify(d)}` });
		redirect(303, pageUrl(params.wiki, m.to));
	}
};
