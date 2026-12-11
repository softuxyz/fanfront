// Independent wikis that a Fandom wiki has moved to, or that replace it.
// The list comes from Indie Wiki Buddy (see src/lib/server/indie/); this file
// holds what both the server and the browser need.

export interface IndieWiki {
	name: string;
	/** Host plus optional path, no scheme: "minecraft.wiki", "ark.wiki.gg/de". */
	base: string;
	platform: string;
	contentPath: string;
	prefix: string;
	suffix: string;
	mainPage: string;
	/** The Fandom wiki's main page, which maps to `mainPage`. */
	originMainPage: string;
	official: boolean;
	host?: string;
}

/** What to do on a Fandom wiki that has an independent alternative. */
export type IndieMode = 'banner' | 'redirect' | 'off';
export const INDIE_MODES: IndieMode[] = ['banner', 'redirect', 'off'];
export const INDIE_COOKIE = 'ff_indie';

export function isIndieMode(v: unknown): v is IndieMode {
	return INDIE_MODES.includes(v as IndieMode);
}

const norm = (t: string) => t.replace(/ /g, '_');

/** The address of `title` (or the main page) on the independent wiki. */
export function indieUrl(w: IndieWiki, title?: string): string {
	const root = `https://${w.base}`;
	if (w.platform !== 'mediawiki') return root + '/';
	const t = !title || norm(title) === norm(w.originMainPage) ? w.mainPage : w.prefix + norm(title) + w.suffix;
	const path = t
		.split('/')
		.map((seg) => encodeURIComponent(seg).replace(/%3A/gi, ':'))
		.join('/');
	return root + w.contentPath + path;
}
