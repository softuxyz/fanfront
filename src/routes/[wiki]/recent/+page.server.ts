import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const showBots = url.searchParams.has('bots');
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'recentchanges',
			rcprop: 'title|ids|sizes|flags|user|comment|timestamp',
			rctype: 'edit|new',
			rclimit: 100,
			rcshow: showBots ? undefined : '!bot'
		});
		return {
			showBots,
			changes: d.query.recentchanges.map((c: any) => ({
				title: c.title as string,
				type: c.type as string,
				user: c.user as string,
				comment: c.comment as string,
				timestamp: c.timestamp as string,
				revid: c.revid as number,
				old_revid: c.old_revid as number,
				delta: (c.newlen ?? 0) - (c.oldlen ?? 0),
				minor: !!c.minor,
				bot: !!c.bot
			}))
		};
	} catch (e) {
		rethrow(e);
	}
};
