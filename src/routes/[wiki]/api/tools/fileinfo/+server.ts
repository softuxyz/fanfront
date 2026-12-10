import { error, json } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import type { RequestHandler } from './$types';

export interface FileVersion {
	timestamp: string;
	user: string;
	size: number;
	width?: number;
	height?: number;
	duration?: number;
	comment: string;
	url: string;
	thumburl?: string;
	mime: string;
}

/** Image info, upload history, usage and duplicates of a File: page. */
export const GET: RequestHandler = async ({ params, url }) => {
	const title = url.searchParams.get('title');
	if (!title) error(400, 'title required');
	const mw = new MW(params.wiki);
	try {
		const d = await mw.get({
			action: 'query',
			titles: title,
			redirects: true,
			prop: 'imageinfo|duplicatefiles',
			iiprop: 'url|size|mime|user|timestamp|comment',
			iilimit: 50,
			iiurlwidth: 1000,
			dflimit: 20
		});
		const page = d.query.pages?.[0];
		// Usage of the file the title resolves to (also through its redirects).
		const u = page?.missing
			? { query: {} }
			: await mw.get({ action: 'query', list: 'imageusage', iutitle: page.title, iuredirect: true, iulimit: 100 });
		const versions: FileVersion[] = (page?.imageinfo ?? []).map((i: any) => ({
			timestamp: i.timestamp,
			user: i.user ?? '',
			size: i.size,
			width: i.width || undefined,
			height: i.height || undefined,
			duration: i.duration,
			comment: i.comment ?? '',
			url: i.url,
			thumburl: i.thumburl,
			mime: i.mime ?? ''
		}));
		return json(
			{
				title: (page?.title as string) ?? title,
				exists: !page?.missing,
				repository: page?.imagerepository as string | undefined,
				versions,
				usage: (u.query.imageusage ?? []).map((u: any) => ({ title: u.title as string, redirect: !!u.redirect })),
				moreUsage: !!(u as any).continue?.iucontinue,
				duplicates: (page?.duplicatefiles ?? []).map((f: any) => f.name.replace(/_/g, ' ') as string)
			},
			{ headers: { 'Cache-Control': 'private, max-age=60' } }
		);
	} catch (e) {
		if (e instanceof ApiError) return json({ error: e.info }, { status: 502 });
		throw e;
	}
};
