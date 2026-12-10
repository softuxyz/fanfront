import { json } from '@sveltejs/kit';
import { getNotifications, markAllRead } from '#lib/server/notifications.ts';
import type { RequestHandler } from './$types';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.session?.creds) return json({ ok: false, reason: 'loggedout' }, { headers: NO_STORE });
	return json(await getNotifications(locals.session), { headers: NO_STORE });
};

/** Mark every notification as read. */
export const POST: RequestHandler = async ({ locals }) => {
	if (!locals.session?.creds) return json({ ok: false }, { status: 401 });
	const ok = await markAllRead(locals.session);
	return json({ ok }, { status: ok ? 200 : 502 });
};
