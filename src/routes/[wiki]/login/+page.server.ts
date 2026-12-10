import { fail, redirect } from '@sveltejs/kit';
import { ApiError, MW } from '#lib/server/mw.ts';
import { createSession, destroySession, SESSION_COOKIE } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	return { botName: locals.session?.creds?.name };
};

export const actions: Actions = {
	login: async ({ request, params, cookies, locals, url }) => {
		const form = await request.formData();
		const name = String(form.get('name') ?? '').trim();
		const password = String(form.get('password') ?? '');
		if (!name.includes('@') || !password) {
			return fail(400, {
				name,
				error: 'Use your bot password login: “YourName@BotName” and the generated password.'
			});
		}

		destroySession(locals.session?.id);
		const session = createSession();
		try {
			session.username = await new MW(params.wiki, session).login(name, password);
		} catch (e) {
			destroySession(session.id);
			const msg = e instanceof ApiError ? e.info : 'Login failed';
			return fail(400, { name, error: msg });
		}
		session.creds = { name, password };
		session.verified.add(params.wiki);

		cookies.set(SESSION_COOKIE, session.id, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			// Secure when served over HTTPS; plain-HTTP LAN installs still need the cookie.
			secure: url.protocol === 'https:',
			maxAge: 60 * 60 * 24 * 14
		});
		redirect(303, `/${params.wiki}`);
	},

	logout: async ({ params, cookies, locals }) => {
		const s = locals.session;
		if (s) {
			try {
				const mw = new MW(params.wiki, s);
				await mw.post({ action: 'logout', token: await mw.token() });
			} catch {
				// Forget the session locally even if Fandom didn't answer.
			}
			destroySession(s.id);
		}
		cookies.delete(SESSION_COOKIE, { path: '/' });
		redirect(303, `/${params.wiki}`);
	}
};
