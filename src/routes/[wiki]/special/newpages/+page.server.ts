import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

/** Special:NewPages via recent changes of type "new" (Fandom keeps ~90 days). */
export const load: PageServerLoad = async ({ params, url }) => {
	const namespace = url.searchParams.get('namespace') ?? '0';
	const showRedirects = url.searchParams.has('redirects');
	const showBots = url.searchParams.has('bots');
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'recentchanges',
			rctype: 'new',
			rcnamespace: namespace === 'all' ? undefined : namespace,
			rcprop: 'title|ids|sizes|user|comment|timestamp|redirect|flags',
			rcshow: [showRedirects ? '' : '!redirect', showBots ? '' : '!bot'].filter(Boolean).join('|') || undefined,
			rclimit: 50,
			rccontinue: cont
		});
		return {
			namespace,
			showRedirects,
			showBots,
			changes: (d.query.recentchanges ?? []).map((c: any) => ({
				title: c.title,
				type: 'new',
				user: c.user ?? '',
				comment: c.comment ?? '',
				timestamp: c.timestamp,
				revid: c.revid,
				old_revid: 0,
				delta: c.newlen,
				minor: !!c.minor,
				bot: !!c.bot
			})) as {
				title: string;
				type: string;
				user: string;
				comment: string;
				timestamp: string;
				revid: number;
				old_revid: number;
				delta: number;
				minor: boolean;
				bot: boolean;
			}[],
			next: d.continue?.rccontinue as string | undefined,
			first: !cont
		};
	} catch (e) {
		rethrow(e);
	}
};
