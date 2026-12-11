import { INDIE_COOKIE, isIndieMode, type IndieMode, type IndieWiki } from '#lib/indie.ts';
import data from './wikis.json' with { type: 'json' };

const wikis = data.wikis as Record<string, IndieWiki>;

/** The independent wiki that replaces this Fandom wiki, if Indie Wiki Buddy knows one. */
export function findIndie(wiki: string): IndieWiki | undefined {
	return Object.hasOwn(wikis, wiki) ? wikis[wiki] : undefined;
}

/** The server's default, from INDIE_WIKIS: banner (default), redirect or off. */
export function defaultIndieMode(): IndieMode {
	const v = process.env.INDIE_WIKIS?.trim().toLowerCase();
	return isIndieMode(v) ? v : 'banner';
}

/** The visitor's choice, or the server's default. */
export function indieMode(cookies: { get(name: string): string | undefined }): IndieMode {
	const v = cookies.get(INDIE_COOKIE);
	return isIndieMode(v) ? v : defaultIndieMode();
}
