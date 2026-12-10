import { ApiError, MW, rethrow } from '#lib/server/mw.ts';
import { pathToTitle } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

interface Rev {
	revid: number;
	user: string;
	timestamp: string;
	comment: string;
}

const rev = (r: any): Rev | undefined =>
	r ? { revid: r.revid, user: r.user ?? '', timestamp: r.timestamp, comment: r.comment ?? '' } : undefined;

export const load: PageServerLoad = async ({ params, locals }) => {
	const title = pathToTitle(params.title);
	const mw = new MW(params.wiki, locals.session);
	const revq = (dir: 'newer' | 'older') =>
		mw.get({
			action: 'query',
			titles: title,
			redirects: true,
			prop: 'revisions',
			rvprop: 'ids|timestamp|user|comment',
			rvlimit: 1,
			rvdir: dir
		});

	try {
		const [d, first, latest] = await Promise.all([
			mw.get({
				action: 'query',
				titles: title,
				redirects: true,
				prop: 'info|pageprops|templates|categories|redirects',
				inprop: 'protection|watchers|visitingwatchers|talkid|displaytitle|url',
				tllimit: 'max',
				cllimit: 'max',
				clprop: 'hidden|sortkey',
				rdlimit: 'max',
				rdprop: 'title'
			}),
			revq('newer'),
			revq('older')
		]);
		const page = d.query.pages?.[0];
		if (!page || page.invalid) throw new ApiError('invalidtitle', `“${title}” is not a valid page title.`);
		const props: Record<string, string> = { ...(page.pageprops ?? {}) };
		// Fandom's infobox JSON is huge and unreadable; just note it.
		if (props.infoboxes) props.infoboxes = '(portable infobox data)';
		return {
			title: page.title as string,
			redirectedFrom: d.query.redirects?.[0]?.from as string | undefined,
			missing: !!page.missing,
			pageid: page.pageid as number | undefined,
			ns: page.ns as number,
			contentmodel: page.contentmodel as string | undefined,
			pagelanguage: page.pagelanguage as string | undefined,
			length: page.length as number | undefined,
			touched: page.touched as string | undefined,
			lastrevid: page.lastrevid as number | undefined,
			isRedirect: !!page.redirect,
			isNew: !!page.new,
			talkid: page.talkid as number | undefined,
			displaytitle: page.displaytitle as string | undefined,
			fullurl: page.fullurl as string | undefined,
			watchers: page.watchers as number | undefined,
			visitingwatchers: page.visitingwatchers as number | undefined,
			protection: (page.protection ?? []) as { type: string; level: string; expiry: string; cascade?: boolean; source?: string }[],
			pageprops: props,
			templates: (page.templates ?? []).map((t: any) => t.title) as string[],
			moreTemplates: !!d.continue?.tlcontinue,
			categories: (page.categories ?? []).map((c: any) => ({ title: c.title, hidden: !!c.hidden })) as { title: string; hidden: boolean }[],
			redirects: (page.redirects ?? []).map((r: any) => r.title) as string[],
			first: rev(first.query.pages?.[0]?.revisions?.[0]),
			latest: rev(latest.query.pages?.[0]?.revisions?.[0])
		};
	} catch (e) {
		rethrow(e);
	}
};
