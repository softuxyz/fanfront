import { error, fail, redirect } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import { friendlyError, userRights, write } from '#lib/server/pagetools.ts';
import { pageUrl } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

/**
 * /[wiki]/undo?rev=123            undo revision 123
 * /[wiki]/undo?rev=123&after=100  undo revisions 101…123 (everything after 100)
 * /[wiki]/undo?title=Foo          undo the latest edit to Foo
 */
export const load: PageServerLoad = async ({ params, url, locals }) => {
	const mw = new MW(params.wiki, locals.session);
	let rev = Number(url.searchParams.get('rev')) || undefined;
	let after = Number(url.searchParams.get('after')) || undefined;
	const title = url.searchParams.get('title') ?? undefined;
	if (!rev && !title) error(400, 'Say which revision to undo (?rev=…) or which page (?title=…).');

	try {
		const d = await mw.get({
			action: 'query',
			prop: 'revisions|info',
			revids: rev,
			titles: rev ? undefined : title,
			rvprop: 'ids|timestamp|user|comment',
			rvlimit: rev ? undefined : 1
		});
		const page = d.query.pages?.[0];
		const r = page?.revisions?.[0];
		if (!page || page.missing || !r) error(404, 'Revision or page not found.');
		rev = r.revid as number;
		after ??= r.parentid || undefined;
		const isLatest = page.lastrevid === rev;

		let body: string | undefined;
		if (after) {
			// Reverse diff: what the page looks like after undoing.
			const c = await mw.get({ action: 'compare', fromrev: rev, torev: after, prop: 'diff' });
			body = c.compare.body ?? '';
		}

		let canRollback = false;
		if (locals.session?.creds && isLatest) {
			try {
				canRollback = (await userRights(mw)).rights.includes('rollback');
			} catch {
				// Just don't offer it.
			}
		}

		return {
			title: page.title as string,
			rev,
			after,
			range: !!Number(url.searchParams.get('after')),
			isLatest,
			revUser: r.user as string,
			revComment: (r.comment ?? '') as string,
			revTimestamp: r.timestamp as string,
			body,
			canRollback
		};
	} catch (e) {
		rethrow(e);
	}
};

const MESSAGES: Record<string, string> = {
	undofailure: "This edit can't be undone automatically because later edits changed the same lines. Edit the page by hand instead."
};

export const actions: Actions = {
	undo: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = String(f.get('title'));
		const undo = Number(f.get('rev'));
		const undoafter = Number(f.get('after')) || undefined;
		const summary = String(f.get('summary') ?? '');
		let d;
		try {
			d = await write(params.wiki, locals.session, {
				action: 'edit',
				title,
				undo,
				undoafter,
				summary: summary || undefined,
				nocreate: true,
				watchlist: 'nochange'
			});
		} catch (e) {
			const code = (e as { code?: string }).code ?? '';
			return fail(400, { summary, error: MESSAGES[code] ?? friendlyError(e) });
		}
		const r = d.edit;
		if (r?.result === 'Success') redirect(303, pageUrl(params.wiki, r.title ?? title));
		if (r?.captcha) {
			return fail(400, { summary, error: 'Fandom wants a CAPTCHA for this edit, which this app cannot show. Logging in usually avoids it.' });
		}
		return fail(400, { summary, error: `The edit was not undone: ${JSON.stringify(r)}` });
	},

	rollback: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = String(f.get('title'));
		const user = String(f.get('user'));
		const summary = String(f.get('summary') ?? '');
		if (!locals.session?.creds) return fail(401, { summary, error: 'You need to log in to roll back.' });
		try {
			await write(
				params.wiki,
				locals.session,
				{ action: 'rollback', title, user, summary: summary || undefined, watchlist: 'nochange' },
				'rollback'
			);
		} catch (e) {
			return fail(400, { summary, error: friendlyError(e) });
		}
		redirect(303, pageUrl(params.wiki, title));
	}
};
