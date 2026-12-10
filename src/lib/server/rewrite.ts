import { parse, type HTMLElement } from 'node-html-parser';
import { editUrl, isWikiId, pathToTitle } from '#lib/wiki.ts';

interface Section {
	anchor: string;
	index: string;
	fromtitle?: string;
}

const BLOCKED_TAGS = 'script, style[src], iframe, object, embed, link, meta, noscript';
const AD_SELECTORS = [
	'.ad-slot',
	'.top-ads-container',
	'.bottom-ads-container',
	'[id^="gpt-"]',
	'[class*="featured-video"]',
	'.mcf-wrapper',
	'#mixed-content-footer',
	'#toc',
	'.toc'
].join(', ');

/**
 * Map a link found in wiki HTML onto our own routes. Returns undefined when the
 * link should be left alone (an external site, an image file, ...).
 */
function mapHref(href: string, wiki: string, base: URL): string | undefined {
	if (href.startsWith('#')) return href;
	let url: URL;
	try {
		url = new URL(href, base);
	} catch {
		return undefined;
	}
	const host = url.hostname.match(/^([a-z0-9-]+)\.(fandom|wikia)\.(com|org)$/);
	if (!host) return undefined;

	const m = url.pathname.match(/^(?:\/([a-z]{2,3}(?:-[a-z]{2,8})?))?\/(wiki\/(.*)|index\.php)$/);
	if (!m) return undefined;
	const target = host[1] + (m[1] ? '.' + m[1] : '');
	if (!isWikiId(target)) return undefined;

	if (m[3] !== undefined) {
		return `/${target}/wiki/${m[3]}${url.hash}`;
	}
	// index.php?title=X&action=edit(&redlink=1)
	const title = url.searchParams.get('title');
	if (!title) return undefined;
	const action = url.searchParams.get('action');
	if (action === 'edit' || action === 'submit') {
		return editUrl(target, pathToTitle(title), url.searchParams.get('section') ?? undefined);
	}
	if (action === 'history') return `/${target}/history/${title}`;
	return `/${target}/wiki/${title}${url.hash}`;
}

/**
 * Clean up parser output from Fandom so it can be shown directly in our pages:
 * strip scripts/ads, un-lazy images, point links at our routes and add our own
 * section edit links.
 */
export function rewriteHtml(
	html: string,
	wiki: string,
	origin: string,
	opts: { title?: string; sections?: Section[]; editable?: boolean } = {}
): string {
	const root = parse(html, { comment: false });
	const base = new URL(origin + '/');

	root.querySelectorAll(BLOCKED_TAGS).forEach((el) => el.remove());
	root.querySelectorAll(AD_SELECTORS).forEach((el) => el.remove());

	// Strip inline event handlers and javascript: URLs, just in case.
	for (const el of root.querySelectorAll('*')) {
		for (const name of Object.keys(el.attributes)) {
			if (/^on/i.test(name)) el.removeAttribute(name);
		}
		for (const name of ['href', 'src', 'action', 'formaction', 'xlink:href']) {
			const v = el.getAttribute(name);
			if (v && /^\s*(javascript|vbscript|data:text)/i.test(v)) el.removeAttribute(name);
		}
	}

	// Lazy images: real URL lives in data-src.
	for (const img of root.querySelectorAll('img')) {
		const real = img.getAttribute('data-src');
		if (real) {
			img.setAttribute('src', real);
			img.removeAttribute('data-src');
		}
		img.classList.remove('lazyload');
		img.setAttribute('loading', 'lazy');
		img.setAttribute('referrerpolicy', 'no-referrer');
	}

	for (const a of root.querySelectorAll('a[href]')) {
		const href = a.getAttribute('href')!;
		const mapped = mapHref(href, wiki, base);
		if (mapped) {
			a.setAttribute('href', mapped);
			if (href.includes('redlink=1')) a.classList.add('new');
		} else if (!href.startsWith('/') && !href.startsWith('#')) {
			a.setAttribute('target', '_blank');
			a.setAttribute('rel', 'noopener noreferrer');
		} else {
			// Some other path on the wiki (Special pages etc.): send to Fandom.
			a.setAttribute('href', new URL(href, base).toString());
			a.setAttribute('target', '_blank');
			a.setAttribute('rel', 'noopener noreferrer');
		}
	}

	// Section edit links. Only sections from this page itself (not ones
	// transcluded from templates) can be edited by number.
	const byAnchor = new Map<string, Section>();
	for (const s of opts.sections ?? []) byAnchor.set(s.anchor, s);
	for (const span of root.querySelectorAll('.mw-editsection')) {
		const heading = span.parentNode as HTMLElement;
		const id = heading.querySelector('.mw-headline')?.getAttribute('id');
		const s = id ? byAnchor.get(id) : undefined;
		if (opts.editable && opts.title && s && /^\d+$/.test(s.index)) {
			span.set_content(
				`<a class="section-edit" href="${editUrl(wiki, opts.title, s.index)}">edit</a>`
			);
		} else {
			span.remove();
		}
	}

	return root.toString();
}

/** Search snippets: keep only the highlight spans. */
export function cleanSnippet(html: string): string {
	return html
		.replace(/<span class="searchmatch">(.*?)<\/span>/g, '\u0001$1\u0002')
		.replace(/<[^>]*>/g, '')
		.replace(/\u0001/g, '<mark>')
		.replace(/\u0002/g, '</mark>');
}
