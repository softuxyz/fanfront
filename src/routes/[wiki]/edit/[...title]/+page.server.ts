import { error, fail, redirect } from '@sveltejs/kit';
import { ApiError, MW, rethrow } from '#lib/server/mw.ts';
import { pageUrl, pathToTitle } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const title = pathToTitle(params.title);
	const section = url.searchParams.get('section') ?? undefined;
	const oldid = Number(url.searchParams.get('oldid')) || undefined;
	const mw = new MW(params.wiki, locals.session);

	try {
		const d = await mw.get({
			action: 'query',
			prop: 'revisions|info',
			titles: oldid ? undefined : title,
			revids: oldid,
			rvprop: 'ids|content|timestamp',
			rvslots: 'main',
			rvsection: oldid || section === 'new' ? undefined : section,
			inprop: 'protection',
			curtimestamp: true
		});
		const page = d.query.pages?.[0];
		if (!page || page.invalid) rethrow(new ApiError('invalidtitle', `“${title}” is not a valid page title.`));
		const rev = page.revisions?.[0];
		if (rev?.slots?.main?.nosuchsection) {
			error(404, `“${page.title}” has no section ${section} that can be edited on its own.`);
		}

		// The latest revision id, so "show changes" compares against the current text.
		let baserevid: number | undefined = rev?.revid;
		let basetimestamp: string | undefined = rev?.timestamp;
		if (oldid && page.lastrevid) {
			baserevid = page.lastrevid;
			const latest = await mw.get({ action: 'query', prop: 'revisions', revids: page.lastrevid, rvprop: 'timestamp' });
			basetimestamp = latest.query.pages[0].revisions[0].timestamp;
		}

		const protection = (page.protection ?? []).find((p: any) => p.type === (page.missing ? 'create' : 'edit'));

		return {
			title: page.title as string,
			exists: !page.missing,
			section,
			oldid,
			text: section === 'new' ? '' : ((rev?.slots?.main?.content as string) ?? ''),
			baserevid,
			basetimestamp,
			starttimestamp: d.curtimestamp as string,
			protectedLevel: protection?.level as string | undefined
		};
	} catch (e) {
		rethrow(e);
	}
};

export const actions: Actions = {
	save: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = String(f.get('title'));
		const text = String(f.get('text') ?? '');
		const summary = String(f.get('summary') ?? '');
		const section = String(f.get('section') ?? '') || undefined;
		const minor = f.get('minor') === 'on';
		const basetimestamp = String(f.get('basetimestamp') ?? '') || undefined;
		const starttimestamp = String(f.get('starttimestamp') ?? '') || undefined;
		const keep = { text, summary, minor };

		const session = locals.session;
		const mw = new MW(params.wiki, session);
		const loggedIn = !!session?.creds;

		const attempt = async () =>
			mw.post({
				action: 'edit',
				title,
				text,
				summary: section === 'new' ? undefined : summary,
				section,
				// New talk-page topic: the "summary" field holds the subject.
				sectiontitle: section === 'new' ? summary : undefined,
				minor,
				notminor: !minor,
				basetimestamp,
				starttimestamp,
				// Never save silently as an IP when the user thinks they're logged in.
				assert: loggedIn ? 'user' : undefined,
				watchlist: 'nochange',
				token: await mw.token('csrf')
			});

		let d;
		try {
			if (loggedIn) await mw.ensureLogin();
			try {
				d = await attempt();
			} catch (e) {
				if (loggedIn && e instanceof ApiError && e.code === 'assertuserfailed') {
					session!.verified.delete(params.wiki);
					await mw.ensureLogin();
					d = await attempt();
				} else throw e;
			}
		} catch (e) {
			if (e instanceof ApiError) {
				const messages: Record<string, string> = {
					editconflict:
						'Someone else edited this page after you opened it. Copy your text, reload the editor, and apply your change again.',
					protectedpage: 'This page is protected; your account cannot edit it.',
					assertuserfailed: 'Your Fandom login expired. Log in again and retry.',
					badtoken: 'Your session expired. Please try saving again.',
					spamblacklist: 'Fandom blocked a link in your edit as spam.',
					blocked: 'Your account or IP is blocked from editing this wiki.'
				};
				return fail(400, { ...keep, error: messages[e.code] ?? e.info });
			}
			throw e;
		}

		const r = d.edit;
		if (r?.result === 'Success') {
			redirect(303, pageUrl(params.wiki, r.title ?? title));
		}
		if (r?.captcha) {
			return fail(400, {
				...keep,
				error: 'Fandom wants a CAPTCHA for this edit, which this app cannot show. Logging in usually avoids it.'
			});
		}
		return fail(400, { ...keep, error: `Edit was not saved: ${JSON.stringify(r)}` });
	}
};
