import { error } from '@sveltejs/kit';
import { MW } from '#lib/server/mw.ts';
import { getUserPosts, isId, loadError } from '#lib/server/discussions.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	if (!isId(params.userId)) error(404, 'Not a valid user id');
	const page = Math.max(0, Math.min(10000, Number(url.searchParams.get('page')) || 0));
	try {
		const d = await getUserPosts(new MW(params.wiki, locals.session), params.userId, page);
		return { ...d, page, userId: params.userId };
	} catch (e) {
		loadError(e);
	}
};
