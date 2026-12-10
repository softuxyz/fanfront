import { searchWikis } from '#lib/server/wikisearch.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, request }) => {
	const q = url.searchParams.get('q')?.trim() ?? '';
	const lang = url.searchParams.get('lang') ?? '';
	const page = Math.max(0, Number(url.searchParams.get('page')) || 0);
	if (!q) return { q, lang, search: undefined };

	const search = await searchWikis(q, page, lang);
	if (!lang) {
		// Searching all languages: list wikis in the browser's language first,
		// keeping Fandom's order otherwise.
		const pref = (request.headers.get('accept-language') ?? 'en').split(/[,;-]/)[0].trim().toLowerCase();
		const rank = (l: string) => (l.toLowerCase().split('-')[0] === pref ? 0 : 1);
		search.results = search.results
			.map((r, i) => ({ r, i }))
			.sort((a, b) => rank(a.r.language) - rank(b.r.language) || a.i - b.i)
			.map((x) => x.r);
	}
	return { q, lang, search };
};
