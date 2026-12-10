import { error, fail, redirect } from '@sveltejs/kit';
import { ApiError, MW, rethrow, siteInfo } from '#lib/server/mw.ts';
import {
	createWallReply,
	createWallThread,
	getWallThread,
	getWallThreads,
	wallGreeting,
	wallOwner
} from '#lib/server/walls.ts';
import { pathToTitle, titleToPath } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

/** "User:Foo/bar", "Message_Wall:Foo" → "Foo" */
function ownerName(path: string, namespaces: Record<number, string>): string {
	let name = pathToTitle(path).trim();
	const prefixes = ['User', 'User talk', 'Message Wall', namespaces[2], namespaces[3], namespaces[1200]]
		.filter(Boolean)
		.map((p) => p!.toLowerCase());
	const i = name.indexOf(':');
	if (i > 0 && prefixes.includes(name.slice(0, i).toLowerCase())) name = name.slice(i + 1);
	return name.split('/')[0];
}

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const mw = new MW(params.wiki, locals.session);
	try {
		const site = await siteInfo(params.wiki);
		const name = ownerName(params.user, site.namespaces);
		if (!name) error(404, 'No user given');
		const owner = await wallOwner(mw, name);
		if (!owner) error(404, `There is no user called “${name}” on this wiki.`);
		// Canonical URL: /wiki/wall/Name (drops prefixes, fixes capitalisation).
		if (pathToTitle(params.user) !== owner.name) {
			redirect(301, `/${params.wiki}/wall/${titleToPath(owner.name)}${url.search}`);
		}
		const talkPage = `${site.namespaces[3] ?? 'User talk'}:${owner.name}`;

		const threadId = url.searchParams.get('threadId');
		if (threadId) {
			if (!/^\d+$/.test(threadId)) error(400, 'Bad thread id');
			const thread = await getWallThread(mw, owner.id, threadId);
			if (!thread) error(404, 'This thread does not exist or was deleted.');
			return { owner, talkPage, disabled: false as const, thread };
		}

		const page = Math.max(0, Number(url.searchParams.get('page') ?? 0) || 0);
		const pivot = url.searchParams.get('pivot') ?? undefined;
		const [list, greeting] = await Promise.all([
			getWallThreads(mw, owner.id, page, pivot && /^\d+$/.test(pivot) ? pivot : undefined),
			page === 0 ? wallGreeting(mw, owner.name, site.namespaces) : Promise.resolve(undefined)
		]);
		return { owner, talkPage, disabled: false as const, page, greeting, ...list };
	} catch (e) {
		if (e instanceof ApiError && e.code === 'disabled') {
			const site = await siteInfo(params.wiki);
			const name = ownerName(params.user, site.namespaces);
			return {
				owner: { id: 0, name },
				talkPage: `${site.namespaces[3] ?? 'User talk'}:${name}`,
				disabled: true as const
			};
		}
		rethrow(e);
	}
};

function writeError<K extends object>(e: unknown, keep: K) {
	if (e instanceof ApiError) {
		const msg =
			e.code === 'permissiondenied'
				? 'Fandom refused this post (you may be blocked, or the thread is locked).'
				: e.info;
		return fail(e.code === 'notloggedin' ? 401 : 400, { ...keep, error: msg });
	}
	throw e;
}

export const actions: Actions = {
	thread: async ({ request, params, locals }) => {
		const f = await request.formData();
		const title = String(f.get('title') ?? '').trim();
		const text = String(f.get('text') ?? '').trim();
		const ownerId = Number(f.get('ownerId'));
		const keep = { title, text, action: 'thread' as const };
		if (!title || !text) return fail(400, { ...keep, error: 'Give your message a title and some text.' });
		if (!ownerId) return fail(400, { ...keep, error: 'Unknown wall.' });
		const mw = new MW(params.wiki, locals.session);
		let id: string | undefined;
		try {
			id = await createWallThread(mw, ownerId, title, text);
		} catch (e) {
			return writeError(e, keep);
		}
		redirect(303, id ? `?threadId=${id}` : '?');
	},

	reply: async ({ request, params, locals, url }) => {
		const f = await request.formData();
		const text = String(f.get('text') ?? '').trim();
		const ownerId = Number(f.get('ownerId'));
		const threadId = String(f.get('threadId') ?? '');
		const keep = { text, action: 'reply' as const };
		if (!text) return fail(400, { ...keep, error: 'Write something first.' });
		if (!ownerId || !/^\d+$/.test(threadId)) return fail(400, { ...keep, error: 'Unknown thread.' });
		const mw = new MW(params.wiki, locals.session);
		try {
			await createWallReply(mw, ownerId, threadId, text);
		} catch (e) {
			return writeError(e, keep);
		}
		redirect(303, `${url.pathname}?threadId=${threadId}#latest`);
	}
};
