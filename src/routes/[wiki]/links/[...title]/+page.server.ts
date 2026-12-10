import { MW, rethrow, siteInfo } from '#lib/server/mw.ts';
import { pathToTitle, titleInfo } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

export type LinkKind = 'links' | 'redirects' | 'transclusions' | 'files';

interface Linker {
	title: string;
	ns: number;
	redirect?: boolean;
	/** Pages linking through this redirect (only in "links" mode). */
	via?: { title: string; ns: number }[];
}

export const load: PageServerLoad = async ({ params, url }) => {
	const title = pathToTitle(params.title);
	const site = await siteInfo(params.wiki).catch(rethrow);
	const ns = titleInfo(title, site.namespaces).ns;
	const defaultKind: LinkKind = ns === 10 ? 'transclusions' : 'links';
	let kind = (url.searchParams.get('show') ?? defaultKind) as LinkKind;
	if (!['links', 'redirects', 'transclusions', 'files'].includes(kind)) kind = defaultKind;
	if (kind === 'files' && ns !== 6) kind = 'links';
	const namespace = url.searchParams.get('namespace') ?? '';
	const cont = url.searchParams.get('continue') ?? undefined;
	const limit = 100;
	const mw = new MW(params.wiki);

	try {
		let items: Linker[] = [];
		let next: string | undefined;
		if (kind === 'links' || kind === 'redirects') {
			const d = await mw.get({
				action: 'query',
				list: 'backlinks',
				bltitle: title,
				blnamespace: namespace || undefined,
				blfilterredir: kind === 'redirects' ? 'redirects' : 'all',
				blredirect: kind === 'links',
				bllimit: limit,
				blcontinue: cont
			});
			items = (d.query.backlinks ?? []).map((b: any) => ({
				title: b.title,
				ns: b.ns,
				redirect: !!b.redirect,
				via: b.redirlinks?.map((r: any) => ({ title: r.title, ns: r.ns }))
			}));
			next = d.continue?.blcontinue;
		} else if (kind === 'transclusions') {
			const d = await mw.get({
				action: 'query',
				list: 'embeddedin',
				eititle: title,
				einamespace: namespace || undefined,
				eilimit: limit,
				eicontinue: cont
			});
			items = (d.query.embeddedin ?? []).map((b: any) => ({ title: b.title, ns: b.ns }));
			next = d.continue?.eicontinue;
		} else {
			const d = await mw.get({
				action: 'query',
				list: 'imageusage',
				iutitle: title,
				iunamespace: namespace || undefined,
				iuredirect: true,
				iulimit: limit,
				iucontinue: cont
			});
			items = (d.query.imageusage ?? []).map((b: any) => ({
				title: b.title,
				ns: b.ns,
				redirect: !!b.redirect,
				via: b.redirlinks?.map((r: any) => ({ title: r.title, ns: r.ns }))
			}));
			next = d.continue?.iucontinue;
		}
		return { title, ns, kind, namespace, items, next, first: !cont };
	} catch (e) {
		rethrow(e);
	}
};
