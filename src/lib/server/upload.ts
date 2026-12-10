// Multipart file upload to api.php (action=upload). mw.ts only speaks
// url-encoded, so this builds the multipart request itself, carrying the
// session's Fandom cookies exactly like MW.request does.
import { ApiError, MW } from '#lib/server/mw.ts';
import type { Session } from '#lib/server/session.ts';
import { wikiOrigin } from '#lib/wiki.ts';

const USER_AGENT = 'fanfront/0.1 (self-hosted Fandom reader)';

export interface UploadOptions {
	file: File;
	filename: string;
	/** Wikitext of the new file description page (ignored for re-uploads). */
	text?: string;
	/** Upload summary (shown in the file history). */
	comment?: string;
	ignorewarnings?: boolean;
	watch?: boolean;
}

export interface UploadResult {
	result: 'Success' | 'Warning' | 'Continue' | 'Failure' | string;
	filename?: string;
	/** Present on Warning: lets the user finish the upload without sending the file again. */
	filekey?: string;
	warnings?: Record<string, unknown>;
	imageinfo?: unknown;
}

async function postMultipart(wiki: string, session: Session | undefined, form: FormData): Promise<any> {
	const api = wikiOrigin(wiki) + '/api.php';
	const headers: Record<string, string> = { 'User-Agent': USER_AGENT, 'Accept-Encoding': 'gzip' };
	if (session) {
		const cookie = await session.jar.getCookieString(api);
		if (cookie) headers.Cookie = cookie;
	}
	let res: Response;
	try {
		// fetch sets the multipart Content-Type (with boundary) itself.
		res = await fetch(api, {
			method: 'POST',
			headers,
			body: form,
			redirect: 'manual',
			signal: AbortSignal.timeout(120000)
		});
	} catch (e) {
		throw new ApiError('network', `Could not reach ${wikiOrigin(wiki)}: ${(e as Error).message}`);
	}
	if (session) {
		for (const c of res.headers.getSetCookie()) {
			await session.jar.setCookie(c, api, { ignoreError: true });
		}
	}
	const text = await res.text();
	let data: any;
	try {
		data = JSON.parse(text);
	} catch {
		if (res.status === 413) throw new ApiError('file-too-large', 'The file is too large.');
		throw new ApiError('badresponse', `Unexpected response from the upload API (HTTP ${res.status})`);
	}
	if (data.error) throw new ApiError(data.error.code, data.error.info);
	return data;
}

/**
 * Upload a file. Logged-in sessions send `assert=user`; if Fandom dropped the
 * login in between, it logs in again and retries once.
 */
export async function uploadFile(wiki: string, session: Session | undefined, o: UploadOptions): Promise<UploadResult> {
	const mw = new MW(wiki, session);
	const loggedIn = !!session?.creds;
	const bytes = await o.file.arrayBuffer();

	const attempt = async () => {
		const form = new FormData();
		const fields: Record<string, string | undefined> = {
			action: 'upload',
			format: 'json',
			formatversion: '2',
			filename: o.filename,
			comment: o.comment,
			text: o.text,
			ignorewarnings: o.ignorewarnings ? '1' : undefined,
			watchlist: o.watch ? 'watch' : 'preferences',
			assert: loggedIn ? 'user' : undefined,
			token: await mw.token('csrf')
		};
		for (const [k, v] of Object.entries(fields)) if (v !== undefined) form.set(k, v);
		// The file goes last so the token etc. are read first.
		form.set('file', new Blob([bytes], { type: o.file.type || 'application/octet-stream' }), o.filename);
		return postMultipart(wiki, session, form);
	};

	if (loggedIn) await mw.ensureLogin();
	let d;
	try {
		d = await attempt();
	} catch (e) {
		if (loggedIn && e instanceof ApiError && (e.code === 'assertuserfailed' || e.code === 'badtoken')) {
			session!.verified.delete(wiki);
			await mw.ensureLogin();
			d = await attempt();
		} else throw e;
	}
	return d.upload as UploadResult;
}
