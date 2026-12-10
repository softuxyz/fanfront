import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

/** Special:AllPages and Special:PrefixIndex. */
export const load: PageServerLoad = async ({ params, url }) => {
	const namespace = Number(url.searchParams.get('namespace') ?? 0) || 0;
	const from = url.searchParams.get('from') ?? '';
	const prefix = url.searchParams.get('prefix');
	const redirects = url.searchParams.get('redirects') ?? 'all';
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'allpages',
			apnamespace: namespace,
			apfrom: cont ? undefined : from || undefined,
			apprefix: prefix || undefined,
			apfilterredir: ['all', 'redirects', 'nonredirects'].includes(redirects) ? redirects : 'all',
			apcontinue: cont,
			aplimit: 200
		});
		return {
			namespace,
			from,
			prefix,
			redirects,
			pages: (d.query.allpages ?? []).map((p: any) => p.title) as string[],
			next: d.continue?.apcontinue as string | undefined,
			first: !cont
		};
	} catch (e) {
		rethrow(e);
	}
};
