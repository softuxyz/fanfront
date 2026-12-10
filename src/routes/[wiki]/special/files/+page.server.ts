import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

/** Special:ListFiles / NewFiles: newest uploads first, optionally by one user; or alphabetical. */
export const load: PageServerLoad = async ({ params, url }) => {
	const user = url.searchParams.get('user') ?? '';
	const sort = url.searchParams.get('sort') === 'name' && !user ? 'name' : 'timestamp';
	const from = url.searchParams.get('from') ?? '';
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'allimages',
			aisort: sort,
			aidir: sort === 'timestamp' ? 'descending' : 'ascending',
			aiuser: user || undefined,
			aifrom: sort === 'name' && !cont ? from || undefined : undefined,
			aiprop: 'url|user|timestamp|size|mime',
			aiurlwidth: 240,
			ailimit: 48,
			aicontinue: cont
		});
		return {
			uploader: user,
			sort,
			from,
			files: (d.query.allimages ?? []).map((f: any) => ({
				title: f.title,
				name: f.name.replace(/_/g, ' '),
				url: f.url,
				thumb: f.thumburl ?? f.url,
				mime: f.mime ?? '',
				user: f.user ?? '',
				timestamp: f.timestamp,
				width: f.width,
				height: f.height,
				size: f.size
			})) as {
				title: string;
				name: string;
				url: string;
				thumb: string;
				mime: string;
				user: string;
				timestamp: string;
				width: number;
				height: number;
				size: number;
			}[],
			next: d.continue?.aicontinue as string | undefined,
			first: !cont
		};
	} catch (e) {
		rethrow(e);
	}
};
