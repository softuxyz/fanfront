import { ApiError, MW, rethrow, siteInfo } from '#lib/server/mw.ts';
import { rewriteHtml } from '#lib/server/rewrite.ts';
import { redirect } from '@sveltejs/kit';
import { specialRoute } from '#lib/special.ts';
import { pathToTitle, titleInfo } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

function decode(s: string): string {
	return s
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;/g, "'")
		.replace(/&amp;/g, '&');
}

export interface TocEntry {
	level: number;
	number: string;
	text: string;
	anchor: string;
}

export const load: PageServerLoad = async ({ params, locals, url }) => {
	const requested = pathToTitle(params.title);
	const mw = new MW(params.wiki, locals.session);
	const site = await siteInfo(params.wiki).catch(rethrow);

	const req = titleInfo(requested, site.namespaces);
	if (req.ns === -1) {
		const to = specialRoute(params.wiki, req.text, url.searchParams);
		if (to) redirect(307, to);
		return { missing: true as const, special: true, title: requested, info: req, pageid: 0 };
	}

	let d;
	try {
		d = await mw.get({
			action: 'parse',
			page: requested,
			redirects: true,
			prop: 'text|displaytitle|categories|sections|revid',
			disablelimitreport: true,
			useskin: 'fandomdesktop'
		});
	} catch (e) {
		if (e instanceof ApiError && e.code === 'missingtitle') {
			return { missing: true as const, special: false, title: requested, info: req, pageid: 0 };
		}
		rethrow(e);
	}

	const p = d.parse;
	const html = rewriteHtml(p.text, params.wiki, mw.origin, {
		title: p.title,
		sections: p.sections,
		editable: true
	});

	const toc: TocEntry[] = p.sections.map((s: any) => ({
		level: s.toclevel,
		number: s.number,
		text: decode(s.line.replace(/<[^>]*>/g, '')),
		anchor: s.anchor
	}));

	const categories: string[] = p.categories
		.filter((c: any) => !c.hidden)
		.map((c: any) => c.category.replace(/_/g, ' '));

	// Category pages: also list what's in them.
	let members: { title: string; ns: number }[] = [];
	const categoryNs = site.namespaces[14];
	if (categoryNs && p.title.startsWith(categoryNs + ':')) {
		try {
			const m = await mw.get({
				action: 'query',
				list: 'categorymembers',
				cmtitle: p.title,
				cmlimit: 500,
				cmprop: 'title|type'
			});
			members = m.query.categorymembers;
		} catch {
			// The page itself still renders without its member list.
		}
	}


	return {
		missing: false as const,
		special: false,
		title: p.title as string,
		info: titleInfo(p.title, site.namespaces),
		pageid: p.pageid as number,
		displaytitle: decode((p.displaytitle as string).replace(/<[^>]*>/g, '')),
		redirectedFrom: p.redirects?.[0]?.from as string | undefined,
		revid: p.revid as number,
		html,
		toc,
		categories,
		members
	};
};
