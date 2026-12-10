import { fail } from '@sveltejs/kit';
import { ApiError, MW, rethrow } from '#lib/server/mw.ts';
import { setWatched, withLogin } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const manage = url.searchParams.get('view') === 'manage';
	const showBots = url.searchParams.has('bots');
	const cont = url.searchParams.get('continue') ?? undefined;
	if (!locals.session?.creds) return { needLogin: true as const, manage, showBots };
	const mw = new MW(params.wiki, locals.session);

	try {
		if (manage) {
			// Subject and talk pages are watched together; list the subject pages only.
			const titles: { title: string; ns: number }[] = [];
			let wrcontinue: string | undefined;
			do {
				const d = await withLogin(mw, () =>
					mw.get({ action: 'query', list: 'watchlistraw', wrlimit: 'max', wrcontinue, assert: 'user' })
				);
				for (const w of d.watchlistraw ?? d.query?.watchlistraw ?? []) {
					if (w.ns % 2 === 0) titles.push({ title: w.title, ns: w.ns });
				}
				wrcontinue = d.continue?.wrcontinue;
			} while (wrcontinue && titles.length < 5000);
			titles.sort((a, b) => a.ns - b.ns || a.title.localeCompare(b.title));
			return { needLogin: false as const, manage, showBots, titles, changes: [], next: undefined, paged: false };
		}

		const d = await withLogin(mw, () =>
			mw.get({
				action: 'query',
				list: 'watchlist',
				wlprop: 'ids|title|flags|user|comment|timestamp|sizes',
				wltype: 'edit|new',
				wlshow: showBots ? undefined : '!bot',
				wllimit: 50,
				wlcontinue: cont,
				assert: 'user'
			})
		);
		return {
			needLogin: false as const,
			manage,
			showBots,
			titles: [],
			paged: !!cont,
			next: d.continue?.wlcontinue as string | undefined,
			changes: (d.query?.watchlist ?? []).map((c: any) => ({
				title: c.title as string,
				type: c.type as string,
				user: (c.user as string) ?? '',
				comment: (c.comment as string) ?? '',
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

export const actions: Actions = {
	remove: async ({ request, params, locals }) => {
		if (!locals.session?.creds) return fail(401, { error: 'You need to log in.' });
		const f = await request.formData();
		const titles = f.getAll('title').map(String).filter(Boolean);
		if (!titles.length) return fail(400, { error: 'Select at least one page.' });
		try {
			await setWatched(new MW(params.wiki, locals.session), titles, false);
			return { removed: titles.length };
		} catch (e) {
			if (e instanceof ApiError) return fail(502, { error: e.info });
			throw e;
		}
	}
};
