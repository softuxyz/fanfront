import { MW } from '#lib/server/mw.ts';
import { getFeed, getForums, isId, loadError } from '#lib/server/discussions.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const sort = url.searchParams.get('sort') === 'trending' ? 'trending' : 'latest';
	const forum = url.searchParams.get('forum');
	const pivot = url.searchParams.get('pivot');
	const page = Math.max(0, Math.min(500, Number(url.searchParams.get('page')) || 0));
	const mw = new MW(params.wiki, locals.session);
	try {
		const [forums, feed] = await Promise.all([
			getForums(mw),
			getFeed(mw, {
				sort,
				forumId: isId(forum) ? forum : undefined,
				pivot: isId(pivot) ? pivot : undefined,
				page: isId(pivot) ? page : undefined
			})
		]);
		return {
			sort,
			forumId: isId(forum) ? forum : undefined,
			forums: forums.forums.filter((f) => f.allowsThreads),
			page: isId(pivot) ? page : 0,
			pivot: isId(pivot) ? pivot : undefined,
			...feed
		};
	} catch (e) {
		loadError(e);
	}
};
