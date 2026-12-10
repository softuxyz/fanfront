import { error, json } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import { isWatched, setWatched, withLogin } from '#lib/server/users.ts';
import type { RequestHandler } from './$types';

/** Is `?title=` on the logged-in user's watchlist? */
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const title = url.searchParams.get('title');
	if (!title) error(400, 'title required');
	if (!locals.session?.creds) return json({ loggedIn: false, watched: false });
	const mw = new MW(params.wiki, locals.session);
	try {
		const watched = await withLogin(mw, () => isWatched(mw, title));
		return json({ loggedIn: true, watched }, { headers: { 'Cache-Control': 'private, no-store' } });
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info }, { status: 502 });
		throw e;
	}
};

/** Body: { title: string, watch: boolean } */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const body = await request.json().catch(() => ({}));
	const title = body?.title;
	if (typeof title !== 'string' || !title) error(400, 'title required');
	if (!locals.session?.creds) return json({ error: 'You need to log in to use the watchlist.' }, { status: 401 });
	const mw = new MW(params.wiki, locals.session);
	try {
		const watch = body.watch !== false;
		await setWatched(mw, [title], watch);
		return json({ watched: watch });
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info }, { status: 502 });
		throw e;
	}
};
