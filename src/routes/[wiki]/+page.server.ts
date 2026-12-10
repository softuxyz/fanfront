import { redirect } from '@sveltejs/kit';
import { pageUrl } from '#lib/wiki.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent, params }) => {
	const { site } = await parent();
	redirect(307, pageUrl(params.wiki, site.mainpage));
};
