import { fail, redirect } from '@sveltejs/kit';
import { ApiError, MW, rethrow } from '#lib/server/mw.ts';
import { friendlyError, write } from '#lib/server/pagetools.ts';
import { pageUrl, pathToTitle } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const title = pathToTitle(params.title);
	const mw = new MW(params.wiki, locals.session);
	try {
		const d = await mw.get({
			action: 'query',
			titles: title,
			prop: 'info|revisions',
			inprop: 'talkid',
			rvprop: 'ids|timestamp|user|comment',
			rvlimit: 1,
			list: 'backlinks',
			bltitle: title,
			bllimit: 50
		});
		const page = d.query.pages?.[0];
		if (!page || page.invalid) throw new ApiError('invalidtitle', `“${title}” is not a valid page title.`);
		const r = page.revisions?.[0];
		return {
			title: page.title as string,
			exists: !page.missing,
			length: page.length as number | undefined,
			hasTalk: !!page.talkid,
			isRedirect: !!page.redirect,
			latest: r ? { user: r.user as string, timestamp: r.timestamp as string, comment: (r.comment ?? '') as string } : undefined,
			backlinks: (d.query.backlinks ?? []).length as number,
			moreBacklinks: !!d.continue?.blcontinue
		};
	} catch (e) {
		rethrow(e);
	}
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = pathToTitle(params.title);
		const preset = String(f.get('preset') ?? '');
		const extra = String(f.get('reason') ?? '').trim();
		const reason = [preset, extra].filter(Boolean).join(': ');
		const keep = { preset, reason: extra };
		if (!locals.session?.creds) return fail(401, { ...keep, error: 'You need to log in to delete pages.' });
		try {
			await write(params.wiki, locals.session, {
				action: 'delete',
				title,
				reason,
				deletetalk: f.get('deletetalk') === 'on',
				watchlist: f.get('watch') === 'on' ? 'watch' : 'nochange'
			});
		} catch (e) {
			return fail(400, { ...keep, error: friendlyError(e) });
		}
		redirect(303, pageUrl(params.wiki, title));
	}
};
