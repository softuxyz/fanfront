import { redirect } from '@sveltejs/kit';
import { INDIE_COOKIE, isIndieMode } from '#lib/indie.ts';
import { defaultIndieMode } from '#lib/server/indie/index.ts';
import type { RequestHandler } from './$types';

/** Save the visitor's choice for wikis that have an independent alternative. */
export const POST: RequestHandler = async ({ request, cookies, url }) => {
	const form = await request.formData();
	const mode = form.get('mode');
	const back = String(form.get('back') ?? '/');
	if (isIndieMode(mode)) {
		if (mode === defaultIndieMode()) cookies.delete(INDIE_COOKIE, { path: '/' });
		else
			cookies.set(INDIE_COOKIE, mode, {
				path: '/',
				httpOnly: true,
				sameSite: 'lax',
				secure: url.protocol === 'https:',
				maxAge: 60 * 60 * 24 * 365
			});
	}
	// Only ever go back to a page on this site.
	redirect(303, back.startsWith('/') && !back.startsWith('//') && !back.startsWith('/\\') ? back : '/');
};
