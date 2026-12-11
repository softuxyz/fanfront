import { redirect } from '@sveltejs/kit';
import { MW, rethrow, siteInfo } from '#lib/server/mw.ts';
import { findIndie, indieMode } from '#lib/server/indie/index.ts';
import { indieUrl } from '#lib/indie.ts';
import type { LayoutServerLoad } from './$types';

/** Reading routes that go straight to the independent wiki in redirect mode. */
const READING = new Set(['/[wiki]', '/[wiki]/wiki/[...title]']);

export const load: LayoutServerLoad = async ({ params, locals, cookies, route, url }) => {
	// A wiki that moved off Fandom: send readers there before asking Fandom for anything.
	const indie = findIndie(params.wiki);
	const mode = indieMode(cookies);
	if (indie && mode === 'redirect' && READING.has(route.id ?? '') && !url.searchParams.has('fandom')) {
		const title = (params as { title?: string }).title;
		redirect(307, indieUrl(indie, title), { external: true });
	}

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

	return { wiki: params.wiki, site, user, indie: mode === 'off' ? undefined : indie, indieMode: mode };
};
