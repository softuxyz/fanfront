import { MW, rethrow, siteInfo } from '#lib/server/mw.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ params, locals }) => {
	let site;
	try {
		site = await siteInfo(params.wiki);
	} catch (e) {
		rethrow(e);
	}

	// Logged-in sessions: make sure the login is live on this wiki once.
	const s = locals.session;
	let user: string | undefined = s?.username;
	if (s?.creds && !s.verified.has(params.wiki)) {
		try {
			user = await new MW(params.wiki, s).ensureLogin();
			s.verified.add(params.wiki);
		} catch {
			user = undefined;
		}
	}

	return { wiki: params.wiki, site, user };
};
