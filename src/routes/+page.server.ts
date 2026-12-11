import { searchWikis } from '#lib/server/wikisearch.ts';
import { findIndie, indieMode } from '#lib/server/indie/index.ts';
import { indieUrl } from '#lib/indie.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, request, cookies }) => {
	const mode = indieMode(cookies);
	const q = url.searchParams.get('q')?.trim() ?? '';
	const lang = url.searchParams.get('lang') ?? '';
	const page = Math.max(0, Number(url.searchParams.get('page')) || 0);
	if (!q) return { q, lang, mode, search: undefined };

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
	// Point out wikis that have an independent home (Indie Wiki Buddy's list).
	const indie: Record<string, { name: string; url: string }> = {};
	if (mode !== 'off') {
		for (const r of search.results) {
			const w = findIndie(r.id);
			if (w) indie[r.id] = { name: w.name, url: indieUrl(w) };
		}
	}
	return { q, lang, mode, search, indie };
};
