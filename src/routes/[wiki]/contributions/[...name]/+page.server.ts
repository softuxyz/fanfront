import { error } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import { pathToTitle } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const name = pathToTitle(params.name).replace(/^\/+|\/+$/g, '');
	if (!name) error(404, 'No user given');
	const nsParam = url.searchParams.get('namespace');
	const namespace = nsParam !== null && nsParam !== '' && /^\d+$/.test(nsParam) ? Number(nsParam) : undefined;
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'usercontribs',
			ucuser: name,
			ucprop: 'ids|title|timestamp|comment|size|sizediff|flags',
			uclimit: 50,
			ucnamespace: namespace,
			uccontinue: cont
		});
		const contribs: any[] = d.query?.usercontribs ?? [];
		return {
			name: (contribs[0]?.user as string | undefined) ?? name,
			namespace,
			paged: !!cont,
			next: d.continue?.uccontinue as string | undefined,
			changes: contribs.map((c) => ({
				title: c.title as string,
				type: c.new ? 'new' : 'edit',
				user: c.user as string,
				comment: (c.comment as string) ?? '',
				timestamp: c.timestamp as string,
				revid: c.revid as number,
				old_revid: c.parentid as number,
				delta: c.sizediff as number | undefined,
				minor: !!c.minor,
				bot: false,
				top: !!c.top
			}))
		};
	} catch (e) {
		rethrow(e);
	}
};
