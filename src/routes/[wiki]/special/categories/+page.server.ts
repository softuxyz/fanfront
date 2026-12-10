import { MW, rethrow } from '#lib/server/mw.ts';
import type { PageServerLoad } from './$types';

/** Special:Categories: every category that has members. */
export const load: PageServerLoad = async ({ params, url }) => {
	const from = url.searchParams.get('from') ?? '';
	const prefix = url.searchParams.get('prefix') ?? '';
	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'allcategories',
			acfrom: cont ? undefined : from || undefined,
			acprefix: prefix || undefined,
			acprop: 'size|hidden',
			acmin: 1,
			aclimit: 200,
			accontinue: cont
		});
		return {
			from,
			prefix,
			categories: (d.query.allcategories ?? []).map((c: any) => ({
				name: c.category,
				size: c.size,
				pages: c.pages,
				files: c.files,
				subcats: c.subcats,
				hidden: !!c.hidden
			})) as { name: string; size: number; pages: number; files: number; subcats: number; hidden: boolean }[],
			next: d.continue?.accontinue as string | undefined,
			first: !cont
		};
	} catch (e) {
		rethrow(e);
	}
};
