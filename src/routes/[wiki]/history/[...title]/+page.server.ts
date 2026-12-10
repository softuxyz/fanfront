import { MW, rethrow } from '#lib/server/mw.ts';
import { pathToTitle } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const title = pathToTitle(params.title);
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			prop: 'revisions',
			titles: title,
			rvprop: 'ids|timestamp|user|comment|size|flags',
			rvlimit: 50,
			rvcontinue: cont
		});
		const page = d.query.pages[0];
		const revs: any[] = page.revisions ?? [];
		return {
			title: page.title as string,
			missing: !!page.missing,
			next: d.continue?.rvcontinue as string | undefined,
			changes: revs.map((r, i) => ({
				title: page.title as string,
				type: 'edit',
				user: r.user as string,
				comment: r.comment as string,
				timestamp: r.timestamp as string,
				revid: r.revid as number,
				old_revid: r.parentid as number,
				// Size delta needs the next-older revision; the last row on a page
				// may not have it.
				delta: revs[i + 1] ? r.size - revs[i + 1].size : r.parentid ? undefined : r.size,
				minor: !!r.minor,
				bot: false
			}))
		};
	} catch (e) {
		rethrow(e);
	}
};
