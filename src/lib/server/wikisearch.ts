import { resolveInput } from '#lib/wiki.ts';

const SEARCH = 'https://services.fandom.com/unified-search/community-search';

export interface WikiResult {
	/** Our wiki id, e.g. "onepiece" or "onepiece.es". */
	id: string;
	name: string;
	description: string;
	language: string;
	hub?: string;
	thumbnail?: string;
	pageCount?: number;
	url: string;
}

export interface WikiSearch {
	results: WikiResult[];
	total: number;
	page: number;
	pages: number;
	error?: string;
}

/** Search Fandom for wikis ("communities") by name, using Fandom's own search service. */
export async function searchWikis(query: string, page = 0, lang = ''): Promise<WikiSearch> {
	const qs = new URLSearchParams({ query, limit: '24', page: String(page) });
	if (lang) qs.set('lang', lang);
	try {
		const res = await fetch(`${SEARCH}?${qs}`, {
			headers: { 'User-Agent': 'fanfront/0.1 (self-hosted Fandom reader)', Accept: 'application/json' },
			signal: AbortSignal.timeout(10000)
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const d = await res.json();
		const results: WikiResult[] = [];
		for (const r of d.results ?? []) {
			const path = resolveInput(String(r.url ?? ''));
			if (!path) continue;
			results.push({
				id: path.slice(1),
				name: String(r.name ?? path.slice(1)),
				description: String(r.description ?? ''),
				language: String(r.language ?? ''),
				hub: r.hub || undefined,
				thumbnail: r.thumbnail || undefined,
				pageCount: typeof r.pageCount === 'number' ? r.pageCount : undefined,
				url: String(r.url)
			});
		}
		return {
			results,
			total: Number(d.totalResultsFound ?? results.length),
			page: Number(d.paging?.current ?? page),
			pages: Number(d.paging?.total ?? 1)
		};
	} catch (e) {
		return {
			results: [],
			total: 0,
			page,
			pages: 0,
			error: `Fandom's wiki search didn't answer (${(e as Error).message}).`
		};
	}
}
