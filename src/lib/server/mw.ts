import { error } from '@sveltejs/kit';
import { isWikiId, wikiOrigin } from '#lib/wiki.ts';
import type { Session } from './session';

const USER_AGENT = 'fanfront/0.1 (self-hosted Fandom reader)';

type Params = Record<string, string | number | boolean | undefined>;

export class ApiError extends Error {
	constructor(
		public code: string,
		public info: string
	) {
		super(info);
	}
}

function encode(params: Params): URLSearchParams {
	const out = new URLSearchParams({ format: 'json', formatversion: '2' });
	for (const [k, v] of Object.entries(params)) {
		if (v === undefined || v === false) continue;
		out.set(k, v === true ? '1' : String(v));
	}
	return out;
}

/** A MediaWiki API client for one Fandom wiki, optionally carrying a login session. */
export class MW {
	readonly origin: string;
	readonly api: string;

	constructor(
		readonly wiki: string,
		readonly session?: Session
	) {
		if (!isWikiId(wiki)) error(404, 'Not a valid wiki name');
		this.origin = wikiOrigin(wiki);
		this.api = this.origin + '/api.php';
	}

	private async request(method: 'GET' | 'POST', params: Params): Promise<any> {
		const body = encode(params);
		const url = method === 'GET' ? `${this.api}?${body}` : this.api;
		const headers: Record<string, string> = {
			'User-Agent': USER_AGENT,
			'Accept-Encoding': 'gzip'
		};
		if (method === 'POST') headers['Content-Type'] = 'application/x-www-form-urlencoded';
		if (this.session) {
			const cookie = await this.session.jar.getCookieString(this.api);
			if (cookie) headers.Cookie = cookie;
		}

		let res: Response;
		try {
			res = await fetch(url, {
				method,
				headers,
				body: method === 'POST' ? body : undefined,
				redirect: 'manual',
				signal: AbortSignal.timeout(20000)
			});
		} catch (e) {
			throw new ApiError('network', `Could not reach ${this.origin}: ${(e as Error).message}`);
		}

		if (this.session) {
			for (const c of res.headers.getSetCookie()) {
				await this.session.jar.setCookie(c, this.api, { ignoreError: true });
			}
		}
		if ((res.status >= 300 && res.status < 400) || res.status === 404 || res.status === 410) {
			// Fandom redirects api.php of wikis that don't exist (or moved).
			throw new ApiError('nowiki', `${this.origin} does not exist or has moved.`);
		}
		const text = await res.text();
		let data: any;
		try {
			data = JSON.parse(text);
		} catch {
			throw new ApiError('badresponse', `Unexpected response from ${this.origin} (HTTP ${res.status})`);
		}
		if (data.error) throw new ApiError(data.error.code, data.error.info);
		return data;
	}

	get(params: Params) {
		return this.request('GET', params);
	}

	/**
	 * Call one of Fandom's own (non-MediaWiki) endpoints on wikia.php, used for
	 * Discussions, article comments, message walls etc. Uses the same login
	 * cookies as the API. `query` goes in the URL; `form` is sent as a
	 * url-encoded POST body and `json` as a JSON POST body.
	 *
	 * Throws ApiError('disabled') when the wiki doesn't have that feature
	 * (Fandom answers "ControllerNotFoundException").
	 */
	async nirvana(
		controller: string,
		method: string,
		query: Params = {},
		opts: { form?: Params; json?: unknown; httpMethod?: 'GET' | 'POST' | 'PUT' | 'DELETE' } = {}
	): Promise<any> {
		const qs = new URLSearchParams({ controller, method, format: 'json' });
		for (const [k, v] of Object.entries(query)) {
			if (v === undefined || v === false) continue;
			qs.set(k, v === true ? '1' : String(v));
		}
		const url = `${this.origin}/wikia.php?${qs}`;
		const headers: Record<string, string> = { 'User-Agent': USER_AGENT, Accept: 'application/json' };
		let body: string | undefined;
		if (opts.form) {
			headers['Content-Type'] = 'application/x-www-form-urlencoded';
			const f = new URLSearchParams();
			for (const [k, v] of Object.entries(opts.form)) {
				if (v === undefined || v === false) continue;
				f.set(k, v === true ? '1' : String(v));
			}
			body = f.toString();
		} else if (opts.json !== undefined) {
			headers['Content-Type'] = 'application/json';
			body = JSON.stringify(opts.json);
		}
		const httpMethod = opts.httpMethod ?? (body !== undefined ? 'POST' : 'GET');
		if (this.session) {
			const cookie = await this.session.jar.getCookieString(url);
			if (cookie) headers.Cookie = cookie;
		}

		let res: Response;
		try {
			res = await fetch(url, {
				method: httpMethod,
				headers,
				body,
				redirect: 'manual',
				signal: AbortSignal.timeout(20000)
			});
		} catch (e) {
			throw new ApiError('network', `Could not reach ${this.origin}: ${(e as Error).message}`);
		}
		if (this.session) {
			for (const c of res.headers.getSetCookie()) {
				await this.session.jar.setCookie(c, url, { ignoreError: true });
			}
		}
		const text = await res.text();
		let data: any = null;
		try {
			data = text ? JSON.parse(text) : null;
		} catch {
			throw new ApiError('badresponse', `Unexpected response from ${controller}.${method} (HTTP ${res.status})`);
		}
		if (res.status >= 400) {
			const err = String(data?.error ?? '');
			// Disabled features answer either ControllerNotFound, or a bare
			// NotFoundException with no details.
			if (err.includes('ControllerNotFound') || (err.endsWith('NotFoundException') && !data?.details)) {
				throw new ApiError('disabled', 'This feature is not enabled on this wiki.');
			}
			const msg = data?.details || data?.title || data?.message || err || `HTTP ${res.status}`;
			throw new ApiError(res.status === 401 || res.status === 403 ? 'permissiondenied' : 'nirvana', String(msg));
		}
		return data;
	}

	post(params: Params) {
		return this.request('POST', params);
	}

	async token(type: 'csrf' | 'login' = 'csrf'): Promise<string> {
		const d = await this.get({ action: 'query', meta: 'tokens', type });
		return d.query.tokens[`${type}token`];
	}

	async userinfo(): Promise<{ name: string; anon: boolean }> {
		const d = await this.get({ action: 'query', meta: 'userinfo' });
		return { name: d.query.userinfo.name, anon: !!d.query.userinfo.anon };
	}

	/** Log in with a bot password ("User@BotName" + generated password). */
	async login(name: string, password: string): Promise<string> {
		const lgtoken = await this.token('login');
		const d = await this.post({ action: 'login', lgname: name, lgpassword: password, lgtoken });
		if (d.login?.result !== 'Success') {
			throw new ApiError('loginfailed', d.login?.reason ?? 'Login failed');
		}
		return d.login.lgusername;
	}

	/**
	 * Make sure the session is logged in on this wiki, logging in again with the
	 * stored bot password if Fandom dropped the session. Returns the user name,
	 * or undefined when browsing anonymously.
	 */
	async ensureLogin(): Promise<string | undefined> {
		const s = this.session;
		if (!s?.creds) return undefined;
		const me = await this.userinfo();
		if (!me.anon) return me.name;
		s.username = await this.login(s.creds.name, s.creds.password);
		return s.username;
	}
}

// --- Site info, cached per wiki ---------------------------------------------

export interface SiteInfo {
	name: string;
	mainpage: string;
	logo?: string;
	lang: string;
	dir: 'ltr' | 'rtl';
	server: string;
	namespaces: Record<number, string>;
}

const siteCache = new Map<string, { at: number; info: SiteInfo }>();

export async function siteInfo(wiki: string): Promise<SiteInfo> {
	const hit = siteCache.get(wiki);
	if (hit && Date.now() - hit.at < 1000 * 60 * 60) return hit.info;
	// Fandom's real wordmark is File:Site-logo.png; siteinfo's "logo" is often a placeholder.
	const d = await new MW(wiki).get({
		action: 'query',
		meta: 'siteinfo',
		siprop: 'general|namespaces',
		titles: 'File:Site-logo.png',
		prop: 'imageinfo',
		iiprop: 'url',
		iiurlheight: 80
	});
	const g = d.query.general;
	const ii = d.query.pages?.[0]?.imageinfo?.[0];
	const siteLogo: string | undefined = ii?.thumburl ?? ii?.url;
	const namespaces: Record<number, string> = {};
	for (const ns of Object.values<any>(d.query.namespaces)) namespaces[ns.id] = ns.name;
	const info: SiteInfo = {
		name: g.sitename,
		mainpage: g.mainpage,
		logo: siteLogo ?? g.logo,
		lang: g.lang,
		dir: g.rtl ? 'rtl' : 'ltr',
		server: g.server,
		namespaces
	};
	siteCache.set(wiki, { at: Date.now(), info });
	return info;
}

/** Convert ApiErrors thrown during a load into SvelteKit HTTP errors. */
export function rethrow(e: unknown): never {
	if (e instanceof ApiError) {
		const status = e.code === 'nowiki' || e.code === 'missingtitle' ? 404 : 502;
		error(status, e.info);
	}
	throw e;
}
