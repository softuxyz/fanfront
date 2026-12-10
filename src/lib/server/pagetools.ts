// Shared helpers for the page-tool routes (move, delete, protect, purge, undo, upload…).
import { ApiError, MW } from '#lib/server/mw.ts';
import type { Session } from '#lib/server/session.ts';

type Params = Record<string, string | number | boolean | undefined>;

const MESSAGES: Record<string, string> = {
	assertuserfailed: 'Your Fandom login expired. Log in again and retry.',
	badtoken: 'Your session expired. Please try again.',
	notoken: 'Your session expired. Please try again.',
	blocked: 'Your account or IP is blocked on this wiki.',
	autoblocked: 'Your IP address is blocked on this wiki.',
	permissiondenied: "Your account doesn't have permission to do that on this wiki.",
	protectedpage: 'This page is protected; your account cannot change it.',
	cantmove: "Your account doesn't have permission to move pages.",
	'cantmove-anon': 'You need to log in to move pages.',
	articleexists: 'A page with the new name already exists. Pick another name or ask an admin to delete it.',
	selfmove: 'The new name is the same as the current one.',
	immobilenamespace: "Pages in this namespace can't be moved.",
	cantdelete: "The page couldn't be deleted; maybe someone else deleted it already.",
	missingtitle: "The page doesn't exist (any more).",
	nosuchrevid: "That revision doesn't exist.",
	undofailure: "The edit can't be undone automatically because later edits conflict with it. Edit the page by hand instead.",
	'undo-failure': "The edit can't be undone automatically because later edits conflict with it. Edit the page by hand instead.",
	alreadyrolled: 'Someone else already edited or rolled back this page since.',
	onlyauthor: 'The page has only one author, so there is nothing to roll back to.',
	editconflict: 'Someone else edited this page in the meantime. Reload and try again.',
	spamblacklist: 'Fandom blocked a link in this edit as spam.',
	ratelimited: "You're doing that too often. Wait a minute and retry.",
	readonly: 'The wiki is in read-only mode right now. Try again later.',
	invalidexpiry: "The expiry time isn't valid. Use e.g. “1 week”, “2027-01-01” or “infinite”.",
	pastexpiry: 'The expiry time is in the past.',
	'fileexists-no-change': 'This exact file is already uploaded under that name.',
	verification_error: "The file's content doesn't match its extension, or the type isn't allowed.",
	'filetype-banned': "Files of this type aren't allowed on this wiki.",
	'file-too-large': 'The file is too large for this wiki.',
	empty_file: 'The file is empty.',
	mustbeloggedin: 'You need to log in to do that.',
	uploaddisabled: 'Uploads are disabled on this wiki.'
};

/** A human-readable message for a failed API write. */
export function friendlyError(e: unknown): string {
	if (e instanceof ApiError) return MESSAGES[e.code] ?? e.info;
	return (e as Error)?.message ?? String(e);
}

/**
 * Run a write against the API the same way the editor does: re-establish the
 * login if needed, add `assert=user` for logged-in sessions so nothing is ever
 * done as an IP by accident, fetch a fresh token, and retry once if Fandom
 * dropped the session in between.
 */
export async function write(
	wiki: string,
	session: Session | undefined,
	params: Params,
	tokenType: 'csrf' | 'rollback' = 'csrf'
): Promise<any> {
	const mw = new MW(wiki, session);
	const loggedIn = !!session?.creds;
	const attempt = async () => {
		const t = await mw.get({ action: 'query', meta: 'tokens', type: tokenType });
		return mw.post({
			...params,
			assert: loggedIn ? 'user' : undefined,
			token: t.query.tokens[`${tokenType}token`]
		});
	};
	if (loggedIn) await mw.ensureLogin();
	try {
		return await attempt();
	} catch (e) {
		if (loggedIn && e instanceof ApiError && (e.code === 'assertuserfailed' || e.code === 'badtoken')) {
			session!.verified.delete(wiki);
			await mw.ensureLogin();
			return attempt();
		}
		throw e;
	}
}

/** The logged-in user's rights on this wiki (empty for anonymous sessions). */
export async function userRights(mw: MW): Promise<{ name: string; anon: boolean; rights: string[] }> {
	const d = await mw.get({ action: 'query', meta: 'userinfo', uiprop: 'rights' });
	const u = d.query.userinfo;
	return { name: u.name, anon: !!u.anon, rights: u.rights ?? [] };
}

/** Expiry choices shared by the protect form. */
export const EXPIRIES = [
	['infinite', 'Indefinite'],
	['1 hour', '1 hour'],
	['1 day', '1 day'],
	['3 days', '3 days'],
	['1 week', '1 week'],
	['2 weeks', '2 weeks'],
	['1 month', '1 month'],
	['3 months', '3 months'],
	['6 months', '6 months'],
	['1 year', '1 year']
] as const;
