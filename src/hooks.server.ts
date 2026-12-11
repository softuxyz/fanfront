import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { refreshUpdateInfo } from '#lib/server/updates.ts';
import { getSession, SESSION_COOKIE } from '#lib/server/session.ts';

// Check for a newer FanFront as soon as the server starts.
export const init: ServerInit = () => {
	refreshUpdateInfo();
};

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.session = getSession(event.cookies.get(SESSION_COOKIE));
	const response = await resolve(event);
	// Our pages show images straight from Fandom's CDN; never leak which page
	// you were reading to it.
	response.headers.set('Referrer-Policy', 'no-referrer');
	return response;
};
