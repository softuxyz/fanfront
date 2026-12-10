import { error } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import { pathToTitle } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

/** Fandom's "User blog" namespace. */
const BLOG_NS = 500;

export const load: PageServerLoad = async ({ params, url, parent }) => {
	const name = pathToTitle(params.name).replace(/^\/+|\/+$/g, '');
	if (!name) error(404, 'No user given');
	const { site } = await parent();
	if (!site.namespaces[BLOG_NS]) return { name, enabled: false as const, posts: [], next: undefined, paged: false };

	const cont = url.searchParams.get('continue') ?? undefined;
	try {
		// Page creations by this user in the blog namespace, newest first.
		const d = await new MW(params.wiki).get({
			action: 'query',
			list: 'usercontribs',
			ucuser: name,
			ucnamespace: BLOG_NS,
			ucshow: 'new',
			ucprop: 'title|timestamp|size',
			uclimit: 50,
			uccontinue: cont
		});
		const prefix = `${site.namespaces[BLOG_NS]}:`;
		const posts = (d.query?.usercontribs ?? [])
			.filter((c: any) => typeof c.title === 'string' && c.title.includes('/'))
			.map((c: any) => ({
				title: c.title as string,
				// "User blog:Name/Post title" → "Post title"
				label: (c.title as string).slice(prefix.length).split('/').slice(1).join('/') || c.title,
				timestamp: c.timestamp as string,
				size: c.size as number
			}));
		return {
			name: (d.query?.usercontribs?.[0]?.user as string | undefined) ?? name,
			enabled: true as const,
			posts,
			paged: !!cont,
			next: d.continue?.uccontinue as string | undefined
		};
	} catch (e) {
		rethrow(e);
	}
};
