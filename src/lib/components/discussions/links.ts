import { wikiOrigin } from '#lib/wiki.ts';

/**
 * Map a link found in a post to one of our routes when it points at the same
 * wiki (articles, discussion threads), otherwise keep it as an external link.
 * Returns undefined for anything that isn't http(s).
 */
export function postHref(href: unknown, wiki: string): { href: string; external: boolean } | undefined {
	if (typeof href !== 'string') return undefined;
	let u: URL;
	try {
		u = new URL(href, wikiOrigin(wiki) + '/');
	} catch {
		return undefined;
	}
	if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined;
	const origin = new URL(wikiOrigin(wiki));
	const base = origin.pathname.replace(/\/$/, '');
	if (u.hostname === origin.hostname && (base === '' || u.pathname.startsWith(base + '/'))) {
		const path = u.pathname.slice(base.length);
		const art = path.match(/^\/wiki\/(.+)$/);
		if (art) return { href: `/${wiki}/wiki/${art[1]}${u.hash}`, external: false };
		const thread = path.match(/^\/f\/p\/(\d+)/);
		if (thread) return { href: `/${wiki}/f/p/${thread[1]}`, external: false };
		const fuser = path.match(/^\/f\/u\/(\d+)/);
		if (fuser) return { href: `/${wiki}/f/u/${fuser[1]}`, external: false };
		if (path === '/f' || path === '/f/') return { href: `/${wiki}/f`, external: false };
	}
	return { href: u.href, external: true };
}
