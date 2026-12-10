import { json } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import { userRights } from '#lib/server/pagetools.ts';
import type { RequestHandler } from './$types';

/** The current session's rights on this wiki (used by the page tools menu). */
export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.session?.creds) return json({ anon: true, rights: [] });
	try {
		const mw = new MW(params.wiki, locals.session);
		await mw.ensureLogin();
		return json(await userRights(mw), { headers: { 'Cache-Control': 'private, max-age=300' } });
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info, rights: [] }, { status: 502 });
		throw e;
	}
};
