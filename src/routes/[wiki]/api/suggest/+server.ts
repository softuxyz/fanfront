import { json } from '@sveltejs/kit';
import { MW } from '#lib/server/mw.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, url }) => {
	const q = url.searchParams.get('q')?.trim();
	if (!q) return json([]);
	const mw = new MW(params.wiki);
	// Exact title-prefix matches first (MediaWiki capitalises the first letter),
	// then Fandom's fuzzier search results.
	const [prefix, fuzzy] = await Promise.all([
		mw
			.get({
				action: 'query',
				list: 'allpages',
				apprefix: q[0].toUpperCase() + q.slice(1).replace(/ /g, '_'),
				aplimit: 8,
				apnamespace: 0
			})
			.then((d) => d.query.allpages.map((p: { title: string }) => p.title) as string[])
			.catch(() => [] as string[]),
		mw
			.get({ action: 'opensearch', search: q, limit: 8, namespace: 0, redirects: 'resolve' })
			.then((d) => d[1] as string[])
			.catch(() => [] as string[])
	]);
	const titles = [...new Set([...prefix, ...fuzzy])].slice(0, 8);
	return json(titles, { headers: { 'Cache-Control': 'max-age=60' } });
};
