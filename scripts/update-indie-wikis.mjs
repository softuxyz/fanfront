// Refresh the bundled list of independent wikis from Indie Wiki Buddy
// (https://github.com/IndieWikiBuddy/indie-wiki-buddy, MIT licence).
//
//   node scripts/update-indie-wikis.mjs
//
// Keeps only the Fandom origins, keyed by FanFront's wiki id
// ("minecraft", "animalcrossing.de"), and writes
// src/lib/server/indie/wikis.json.

import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = 'https://raw.githubusercontent.com/IndieWikiBuddy/indie-wiki-buddy/main/data/data.json';
const OUT = new URL('../src/lib/server/indie/wikis.json', import.meta.url);
// A host (any script, at least one dot, no user, port or query) and optional
// path; then a content path that stays on that host.
const SAFE_BASE = /^[^\s/@:\\?#.]+(\.[^\s/@:\\?#.]+)+(\/[^\s\\?#@]*)?$/u;
const SAFE_PATH = /^\/(?![\/\\])[^\s\\#]*$/u;

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`${SOURCE}: HTTP ${res.status}`);
const data = await res.json();
if (data.schemaVersion !== 1) throw new Error(`Unknown schemaVersion ${data.schemaVersion}`);

const wikis = {};
for (const s of data.sites) {
	for (const o of s.origins) {
		const m = o.origin_base_url.toLowerCase().match(/^([a-z0-9-]+)\.fandom\.com(?:\/([a-z]{2,3}(?:-[a-z]{2,8})?))?\/?$/);
		if (!m) continue;
		const id = m[1] + (m[2] ? '.' + m[2] : '');
		if (wikis[id]) continue; // first entry wins
		// The list arrives unreviewed by the scheduled workflow: only accept
		// plain hosts and paths, so an entry can't point anywhere unexpected.
		if (!SAFE_BASE.test(s.destination_base_url) || !SAFE_PATH.test(s.destination_content_path)) {
			console.warn(`Skipping ${s.id}: unexpected destination ${s.destination_base_url}${s.destination_content_path}`);
			continue;
		}
		wikis[id] = {
			name: s.destination,
			base: s.destination_base_url,
			platform: s.destination_platform,
			contentPath: s.destination_content_path,
			prefix: o.destination_content_prefix ?? s.destination_content_prefix ?? '',
			suffix: s.destination_content_suffix ?? '',
			mainPage: s.destination_main_page,
			originMainPage: o.origin_main_page,
			official: (s.tags ?? []).includes('official'),
			...(s.destination_host ? { host: s.destination_host } : {})
		};
	}
}

const sorted = Object.fromEntries(Object.entries(wikis).sort(([a], [b]) => a.localeCompare(b)));
let old;
try {
	old = JSON.parse(await readFile(OUT, 'utf8'));
} catch {}
if (old && JSON.stringify(old.wikis) === JSON.stringify(sorted)) {
	console.log(`No changes (${Object.keys(sorted).length} wikis).`);
	process.exit(0);
}
if (Object.keys(sorted).length < 500) {
	// Guard against a broken or truncated upstream file wiping the list.
	throw new Error(`Only ${Object.keys(sorted).length} Fandom wikis found; refusing to overwrite.`);
}

const out = { source: 'Indie Wiki Buddy', commit: data.commit, generated: data.generated, wikis: sorted };
await writeFile(OUT, JSON.stringify(out, null, '\t') + '\n');
console.log(`Wrote ${Object.keys(sorted).length} Fandom wikis from Indie Wiki Buddy ${data.commit.slice(0, 7)}.`);
