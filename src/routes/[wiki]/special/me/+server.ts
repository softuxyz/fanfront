import { redirect } from '@sveltejs/kit';
import { siteInfo } from '#lib/server/mw.ts';
import { pageUrl, titleToPath, userUrl } from '#lib/wiki.ts';
import type { RequestHandler } from './$types';

/** Special:MyPage, MyTalk, MyContributions, MyUploads for the logged-in user. */
export const GET: RequestHandler = async ({ params, locals, url }) => {
	const user = locals.session?.username;
	if (!user) redirect(303, `/${params.wiki}/login`);
	const sub = url.searchParams.get('sub');
	switch (url.searchParams.get('to')) {
		case 'talk': {
			const site = await siteInfo(params.wiki);
			redirect(303, pageUrl(params.wiki, `${site.namespaces[3] ?? 'User talk'}:${user}`));
		}
		case 'contributions':
			redirect(303, `/${params.wiki}/contributions/${titleToPath(user)}`);
		case 'uploads':
			redirect(303, `/${params.wiki}/special/files?user=${encodeURIComponent(user)}`);
		default: {
			if (!sub) redirect(303, userUrl(params.wiki, user));
			const site = await siteInfo(params.wiki);
			redirect(303, pageUrl(params.wiki, `${site.namespaces[2] ?? 'User'}:${user}/${sub}`));
		}
	}
};
