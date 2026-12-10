import { redirect } from '@sveltejs/kit';
import { pageUrl, pathToTitle } from '#lib/wiki.ts';
import type { RequestHandler } from './$types';

/** /[wiki]/user/Name → the User: page (which shows the user banner). */
export const GET: RequestHandler = ({ params, url }) => {
	const name = pathToTitle(params.name).replace(/^\/+|\/+$/g, '');
	if (!name) redirect(307, `/${params.wiki}/recent`);
	redirect(307, pageUrl(params.wiki, `User:${name}`) + url.search);
};
