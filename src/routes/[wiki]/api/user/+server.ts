import { error, json } from '@sveltejs/kit';
import { ApiError } from '#lib/server/mw.ts';
import { getUserProfile } from '#lib/server/users.ts';
import type { RequestHandler } from './$types';

/** Profile data for the user banner: `?name=`. */
export const GET: RequestHandler = async ({ params, url }) => {
	const name = url.searchParams.get('name')?.replace(/_/g, ' ').trim();
	if (!name) error(400, 'name required');
	try {
		const profile = await getUserProfile(params.wiki, name);
		return json(profile, { headers: { 'Cache-Control': 'public, max-age=300' } });
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info }, { status: 502 });
		throw e;
	}
};
