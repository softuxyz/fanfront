import { error } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import { REPORTS } from '#lib/special.ts';
import type { PageServerLoad } from './$types';

/** Maintenance reports from list=querypage (Wanted pages, Uncategorized pages…). */
export const load: PageServerLoad = async ({ params, url }) => {
	const name = params.name;
	if (!(name in REPORTS)) error(404, 'Unknown report');
	const offset = Number(url.searchParams.get('offset')) || 0;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'querypage',
			qppage: name,
			qplimit: 100,
			qpoffset: offset || undefined
		});
		const q = d.query.querypage ?? {};
		return {
			name,
			label: REPORTS[name],
			offset,
			cached: q.cached ? ((q.cachedtimestamp as string | undefined) ?? '') : undefined,
			results: (q.results ?? []).map((r: any) => ({
				title: r.title,
				value: r.value,
				// Wanted*: value is the number of links; Short/Long: bytes; Ancient: timestamp.
				timestamp: r.timestamp as string | undefined,
				databaseResult: r.databaseResult
			})) as { title: string; value: string; timestamp?: string }[],
			next: (d.continue?.qpoffset as number | undefined) ?? undefined
		};
	} catch (e) {
		rethrow(e);
	}
};
