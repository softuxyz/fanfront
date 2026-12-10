// Maps Special: pages onto FanFront routes.
// OWNED BY: page-tools agent. Keep the signature stable; the article route calls it.

import { titleToPath } from '#lib/wiki.ts';

/** Query-page reports (list=querypage) FanFront shows under /[wiki]/special/report/<Name>. */
export const REPORTS: Record<string, string> = {
	Uncategorizedpages: 'Uncategorized pages',
	Uncategorizedcategories: 'Uncategorized categories',
	Uncategorizedimages: 'Uncategorized files',
	Uncategorizedtemplates: 'Uncategorized templates',
	Wantedpages: 'Wanted pages',
	Wantedcategories: 'Wanted categories',
	Wantedfiles: 'Wanted files',
	Wantedtemplates: 'Wanted templates',
	Deadendpages: 'Dead-end pages',
	Lonelypages: 'Orphaned pages',
	Shortpages: 'Short pages',
	Longpages: 'Long pages',
	Ancientpages: 'Oldest pages',
	Fewestrevisions: 'Pages with the fewest revisions',
	Mostlinked: 'Most linked-to pages',
	Mostlinkedcategories: 'Most linked-to categories',
	Mostlinkedtemplates: 'Most transcluded templates',
	Mostcategories: 'Pages with the most categories',
	Unusedimages: 'Unused files',
	Unusedcategories: 'Unused categories',
	Unusedtemplates: 'Unused templates',
	Unwatchedpages: 'Unwatched pages',
	BrokenRedirects: 'Broken redirects',
	DoubleRedirects: 'Double redirects',
	Listredirects: 'Redirects',
	Withoutinterwiki: 'Pages without language links',
	Protectedpages: 'Protected pages',
	Protectedtitles: 'Protected titles'
};

const reportByLower = new Map(Object.keys(REPORTS).map((k) => [k.toLowerCase(), k]));

function qs(params: Record<string, string | null | undefined>): string {
	const out = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) if (v) out.set(k, v);
	const s = out.toString();
	return s ? '?' + s : '';
}

/**
 * Given a special page name (without the "Special:" prefix, e.g. "Contributions/Foo"
 * or "RecentChanges") and the request's query string, return the FanFront path
 * that implements it, or null when FanFront has no equivalent.
 */
export function specialRoute(wiki: string, name: string, search: URLSearchParams): string | null {
	const [page, ...rest] = name.split('/');
	const sub = rest.join('/').replace(/_/g, ' ');
	const target = sub || search.get('target') || search.get('page') || '';
	const key = page.toLowerCase().replace(/[_ ]/g, '');
	const base = `/${wiki}`;

	switch (key) {
		case 'recentchanges':
		case 'recentchangeslinked':
			return `${base}/recent`;
		case 'random':
		case 'randompage':
			return `${base}/random`;
		case 'search':
			return `${base}/search?q=${encodeURIComponent(search.get('search') ?? sub)}`;
		case 'userlogin':
		case 'login':
		case 'userlogout':
		case 'botpasswords':
			return `${base}/login`;
		case 'preferences':
			return `${base}/login`;
		case 'mypage':
			return `${base}/special/me${sub ? '?sub=' + encodeURIComponent(sub) : ''}`;
		case 'mytalk':
			return `${base}/special/me?to=talk`;
		case 'mycontributions':
			return `${base}/special/me?to=contributions`;
		case 'myuploads':
			return `${base}/special/me?to=uploads`;

		case 'contributions':
		case 'contribs':
			return target ? `${base}/contributions/${titleToPath(target)}` : `${base}/special`;
		case 'watchlist':
		case 'editwatchlist':
			return `${base}/watchlist`;

		case 'whatlinkshere':
			return target ? `${base}/links/${titleToPath(target)}` : `${base}/special`;
		case 'movepage':
		case 'move':
			return target ? `${base}/move/${titleToPath(target)}` : null;
		case 'delete':
			return target ? `${base}/delete/${titleToPath(target)}` : null;
		case 'protect':
			return target ? `${base}/protect/${titleToPath(target)}` : null;
		case 'purge':
			return target ? `${base}/purge/${titleToPath(target)}` : null;
		case 'pageinfo':
		case 'info':
			return target ? `${base}/info/${titleToPath(target)}` : null;
		case 'upload':
		case 'multipleupload':
		case 'uploadwizard':
			return `${base}/upload${qs({ target: search.get('wpDestFile') ?? (sub || null) })}`;

		case 'specialpages':
		case 'specialpage':
			return `${base}/special`;
		case 'allpages':
			return `${base}/special/allpages${qs({ from: sub || search.get('from'), namespace: search.get('namespace') })}`;
		case 'prefixindex':
			return `${base}/special/allpages${qs({ prefix: sub || search.get('prefix'), namespace: search.get('namespace') })}`;
		case 'newpages':
		case 'newfiles':
		case 'newimages':
			return key === 'newpages' ? `${base}/special/newpages` : `${base}/special/files`;
		case 'categories':
		case 'allcategories':
			return `${base}/special/categories${qs({ from: sub || search.get('from') })}`;
		case 'log':
			return `${base}/special/log${qs({ type: sub || search.get('type'), user: search.get('user'), page: search.get('page') })}`;
		case 'listfiles':
		case 'imagelist':
		case 'allfiles':
			return `${base}/special/files${qs({ user: sub || search.get('user') })}`;
		case 'listusers':
		case 'allusers':
		case 'activeusers':
			return `${base}/special/users${qs({ group: sub || search.get('group') })}`;
		case 'listadmins':
			return `${base}/special/users?group=sysop`;
		case 'filepath':
		case 'redirect':
			return null;
		default: {
			const report = reportByLower.get(key);
			if (report) return `${base}/special/report/${report}`;
			return null;
		}
	}
}
