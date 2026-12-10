import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

const GROUPS: Record<string, string> = {
	'': 'All users',
	sysop: 'Administrators',
	'content-moderator': 'Content moderators',
	threadmoderator: 'Discussion moderators',
	rollback: 'Rollbackers',
	bureaucrat: 'Bureaucrats',
	bot: 'Bots'
};

/** Special:ListUsers / ActiveUsers. */
export const load: PageServerLoad = async ({ params, url }) => {
	const group = url.searchParams.get('group') ?? '';
	const from = url.searchParams.get('from') ?? '';
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'allusers',
			augroup: group || undefined,
			aufrom: cont ? undefined : from || undefined,
			auwitheditsonly: !group,
			auprop: 'groups|editcount|registration',
			aulimit: 100,
			aucontinue: cont
		});
		const hidden = new Set(['*', 'user', 'autoconfirmed', 'emailconfirmed']);
		return {
			group,
			from,
			groups: group && !(group in GROUPS) ? { ...GROUPS, [group]: group } : GROUPS,
			users: (d.query.allusers ?? []).map((u: any) => ({
				name: u.name,
				editcount: u.editcount ?? 0,
				registration: u.registration ?? '',
				groups: (u.groups ?? []).filter((g: string) => !hidden.has(g))
			})) as { name: string; editcount: number; registration: string; groups: string[] }[],
			next: d.continue?.aucontinue as string | undefined,
			first: !cont
		};
	} catch (e) {
		rethrow(e);
	}
};
