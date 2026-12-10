import { fail, redirect } from '@sveltejs/kit';
import { ApiError, MW, rethrow } from '#lib/server/mw.ts';
import { EXPIRIES, friendlyError, write } from '#lib/server/pagetools.ts';
import { pageUrl, pathToTitle } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const title = pathToTitle(params.title);
	const mw = new MW(params.wiki, locals.session);
	try {
		const d = await mw.get({
			action: 'query',
			titles: title,
			prop: 'info',
			inprop: 'protection',
			meta: 'siteinfo',
			siprop: 'restrictions'
		});
		const page = d.query.pages?.[0];
		if (!page || page.invalid) throw new ApiError('invalidtitle', `“${title}” is not a valid page title.`);
		const r = d.query.restrictions;
		const protection: { type: string; level: string; expiry: string; source?: string }[] = page.protection ?? [];
		return {
			title: page.title as string,
			exists: !page.missing,
			// Existing pages: edit/move(/upload); missing pages: create.
			types: (page.restrictiontypes ?? (page.missing ? ['create'] : ['edit', 'move'])) as string[],
			levels: (r?.levels ?? ['', 'autoconfirmed', 'sysop']) as string[],
			cascadingLevels: (r?.cascadinglevels ?? ['sysop']) as string[],
			current: protection.filter((p) => !p.source),
			cascaded: protection.filter((p) => p.source),
			expiries: EXPIRIES.map(([v, l]) => ({ value: v, label: l }))
		};
	} catch (e) {
		rethrow(e);
	}
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = pathToTitle(params.title);
		const reason = String(f.get('reason') ?? '');
		const types = String(f.get('types') ?? '').split('|').filter(Boolean);
		const protections: string[] = [];
		const expiry: string[] = [];
		for (const t of types) {
			const level = String(f.get(`level-${t}`) ?? '');
			protections.push(`${t}=${level || 'all'}`);
			let ex = String(f.get(`expiry-${t}`) ?? 'infinite');
			if (ex === 'other') ex = String(f.get(`expiry-other-${t}`) ?? '').trim();
			expiry.push(ex || 'infinite');
		}
		if (!locals.session?.creds) return fail(401, { reason, error: 'You need to log in to protect pages.' });
		if (!protections.length) return fail(400, { reason, error: 'Nothing to change.' });
		try {
			await write(params.wiki, locals.session, {
				action: 'protect',
				title,
				protections: protections.join('|'),
				expiry: expiry.join('|'),
				reason,
				cascade: f.get('cascade') === 'on',
				watchlist: f.get('watch') === 'on' ? 'watch' : 'nochange'
			});
		} catch (e) {
			return fail(400, { reason, error: friendlyError(e) });
		}
		redirect(303, pageUrl(params.wiki, title));
	}
};
