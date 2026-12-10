// Shared (client + server) helpers for addressing Fandom wikis and pages.
//
// A wiki is identified in our URLs by its Fandom subdomain, optionally with a
// language path: "minecraft" -> https://minecraft.fandom.com/
//                "minecraft.de" -> https://minecraft.fandom.com/de/

const WIKI_ID = /^[a-z0-9][a-z0-9-]{0,62}(\.[a-z]{2,3}(-[a-z]{2,8})?)?$/;

export function isWikiId(id: string): boolean {
	return WIKI_ID.test(id);
}

export function wikiOrigin(id: string): string {
	const [sub, lang] = id.split('.');
	return `https://${sub}.fandom.com${lang ? '/' + lang : ''}`;
}

/** MediaWiki titles use underscores in URLs. */
export function titleToPath(title: string): string {
	return title
		.replace(/ /g, '_')
		.split('/')
		.map((seg) => encodeURIComponent(seg).replace(/%3A/gi, ':'))
		.join('/');
}

export function pathToTitle(path: string): string {
	return path.replace(/_/g, ' ');
}

export function pageUrl(wiki: string, title: string, hash?: string): string {
	return `/${wiki}/wiki/${titleToPath(title)}${hash ? '#' + hash : ''}`;
}

export function editUrl(wiki: string, title: string, section?: string | number): string {
	const q = section !== undefined && section !== '' ? `?section=${section}` : '';
	return `/${wiki}/edit/${titleToPath(title)}${q}`;
}

export function historyUrl(wiki: string, title: string): string {
	return `/${wiki}/history/${titleToPath(title)}`;
}

/**
 * Turn whatever the user typed ("minecraft", "minecraft.fandom.com/de",
 * "https://minecraft.fandom.com/wiki/Creeper") into one of our routes.
 */
export function resolveInput(input: string): string | null {
	const raw = input.trim();
	if (!raw) return null;
	const lower = raw.toLowerCase();
	if (isWikiId(lower)) return `/${lower}`;

	let url: URL;
	try {
		url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
	} catch {
		return null;
	}
	const host = url.hostname.toLowerCase().match(/^([a-z0-9-]+)\.(fandom|wikia)\.(com|org)$/);
	if (!host) return null;
	const m = url.pathname.match(/^(?:\/([a-z]{2,3}(?:-[a-z]{2,8})?))?(?:\/wiki\/(.*))?\/?$/i);
	const wiki = host[1] + (m?.[1] ? '.' + m[1].toLowerCase() : '');
	if (!isWikiId(wiki)) return null;
	if (m?.[2]) return `/${wiki}/wiki/${m[2]}`;
	return `/${wiki}`;
}

export function formatDate(ts: string): string {
	return new Date(ts).toLocaleString(undefined, {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	});
}

export interface TitleInfo {
	/** Namespace number (0 = article, 1 = talk, 2 = user, 6 = file, 14 = category, -1 = special…) */
	ns: number;
	/** Title without the namespace prefix. */
	text: string;
	/** The subject page (article / user page…) for this title. */
	subject: string;
	/** The matching talk page, or undefined for namespaces without one (special). */
	talk?: string;
}

/** Split a full title into namespace and text, using the wiki's namespace names. */
export function titleInfo(title: string, namespaces: Record<number, string>): TitleInfo {
	let ns = 0;
	let text = title;
	const i = title.indexOf(':');
	if (i > 0) {
		const prefix = title.slice(0, i).replace(/_/g, ' ').toLowerCase();
		for (const [id, name] of Object.entries(namespaces)) {
			if (name && name.toLowerCase() === prefix) {
				ns = Number(id);
				text = title.slice(i + 1);
				break;
			}
		}
	}
	const full = (n: number) => (namespaces[n] ? `${namespaces[n]}:${text}` : text);
	if (ns < 0) return { ns, text, subject: title };
	const subjectNs = ns & ~1;
	return {
		ns,
		text,
		subject: full(subjectNs),
		talk: namespaces[subjectNs | 1] !== undefined ? full(subjectNs | 1) : undefined
	};
}

export function userUrl(wiki: string, user: string): string {
	return `/${wiki}/user/${titleToPath(user)}`;
}
