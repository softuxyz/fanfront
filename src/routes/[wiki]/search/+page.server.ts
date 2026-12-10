import { MW, rethrow } from '#lib/server/mw.ts';
import { cleanSnippet } from '#lib/server/rewrite.ts';
import type { PageServerLoad } from './$types';

const PER_PAGE = 20;

export const load: PageServerLoad = async ({ params, url }) => {
	const q = url.searchParams.get('q')?.trim() ?? '';
	const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
	if (!q) return { q, results: [], total: 0, offset, next: undefined, exact: undefined };

	const mw = new MW(params.wiki);
	try {
		const d = await mw.get({
			action: 'query',
			list: 'search',
			srsearch: q,
			srlimit: PER_PAGE,
			sroffset: offset,
			srprop: 'snippet|timestamp|wordcount',
			srinfo: 'totalhits'
		});
		// Does a page with exactly this title exist?
		const exactQ = await mw.get({ action: 'query', titles: q, redirects: true });
		const exactPage = exactQ.query.pages?.[0];
		return {
			q,
			offset,
			total: (d.query.searchinfo?.totalhits as number) ?? 0,
			next: d.continue?.sroffset as number | undefined,
			exact: exactPage && !exactPage.missing && !exactPage.invalid ? (exactPage.title as string) : undefined,
			results: d.query.search.map((r: any) => ({
				title: r.title as string,
				snippet: cleanSnippet(r.snippet),
				timestamp: r.timestamp as string,
				words: r.wordcount as number
			}))
		};
	} catch (e) {
		rethrow(e);
	}
};
