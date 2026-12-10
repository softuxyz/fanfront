import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

const LOG_TYPES: Record<string, string> = {
	'': 'All logs',
	create: 'Page creations',
	delete: 'Deletions',
	move: 'Moves',
	protect: 'Protections',
	upload: 'Uploads',
	block: 'Blocks',
	rights: 'User rights',
	newusers: 'New users',
	renameuser: 'User renames',
	merge: 'Merges',
	import: 'Imports',
	patrol: 'Patrols',
	tag: 'Tags',
	managetags: 'Tag management',
	contentmodel: 'Content model changes',
	abusefilter: 'Abuse filter changes'
};

interface LogEntry {
	id: number;
	type: string;
	action: string;
	user: string;
	title: string;
	timestamp: string;
	comment: string;
	/** Short description of the action, e.g. "moved to X" or "blocked for 1 week". */
	summary: string;
	target?: string;
}

function describe(e: any): { summary: string; target?: string } {
	const p = e.params ?? {};
	switch (`${e.type}/${e.action}`) {
		case 'move/move':
		case 'move/move_redir':
			return { summary: `moved${p.suppressredirect ? ' (no redirect)' : ''}`, target: p.target_title };
		case 'protect/protect':
		case 'protect/modify':
			return {
				summary:
					(e.action === 'modify' ? 'changed protection: ' : 'protected: ') +
					(p.details ?? [])
						.map((d: any) => `${d.type}=${d.level} (${d.expiry === 'infinite' || d.expiry === 'infinity' ? 'indefinite' : 'until ' + d.expiry})`)
						.join(', ')
			};
		case 'protect/unprotect':
			return { summary: 'removed protection from' };
		case 'block/block':
		case 'block/reblock':
			return { summary: `${e.action === 'reblock' ? 'changed block of' : 'blocked'} (${p.duration ?? 'indefinite'}${p.flags?.length ? '; ' + p.flags.join(', ') : ''})` };
		case 'block/unblock':
			return { summary: 'unblocked' };
		case 'rights/rights':
		case 'rights/autopromote': {
			const g = (a: any) => (Array.isArray(a) && a.length ? a.join(', ') : '(none)');
			return { summary: `changed groups from ${g(p.oldgroups)} to ${g(p.newgroups)} for` };
		}
		case 'delete/delete':
			return { summary: 'deleted' };
		case 'delete/restore':
			return { summary: 'restored' };
		case 'delete/revision':
		case 'delete/event':
			return { summary: 'changed revision visibility of' };
		case 'upload/upload':
			return { summary: 'uploaded' };
		case 'upload/overwrite':
			return { summary: 'uploaded a new version of' };
		case 'upload/revert':
			return { summary: 'reverted' };
		case 'create/create':
			return { summary: 'created' };
		case 'newusers/create':
		case 'newusers/autocreate':
		case 'newusers/create2':
			return { summary: 'account created:' };
		case 'renameuser/renameuser':
			return { summary: 'renamed user', target: p.newuser };
		case 'merge/merge':
			return { summary: 'merged', target: p.dest };
		default:
			return { summary: `${e.type}/${e.action}` };
	}
}

/** Special:Log. */
export const load: PageServerLoad = async ({ params, url }) => {
	const type = url.searchParams.get('type') ?? '';
	const user = url.searchParams.get('user') ?? '';
	const pageTitle = url.searchParams.get('page') ?? '';
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'logevents',
			letype: type || undefined,
			leuser: user || undefined,
			letitle: pageTitle || undefined,
			leprop: 'ids|title|type|user|timestamp|comment|details',
			lelimit: 50,
			lecontinue: cont
		});
		const entries: LogEntry[] = (d.query.logevents ?? []).map((e: any) => ({
			id: e.logid,
			type: e.type,
			action: e.action,
			user: e.user ?? '',
			title: e.title ?? '',
			timestamp: e.timestamp,
			comment: e.comment ?? '',
			...describe(e)
		}));
		return { type, performer: user, pageTitle, types: LOG_TYPES, entries, next: d.continue?.lecontinue as string | undefined, first: !cont };
	} catch (e) {
		rethrow(e);
	}
};
