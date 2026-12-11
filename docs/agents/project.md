# What FanFront is

FanFront is a self-hosted front end for [Fandom](https://www.fandom.com) wikis. It fetches pages through Fandom's public MediaWiki API, cleans them up on the server, and shows them without ads, autoplay video, cookie walls or age prompts. Logged-in users (with a Fandom *bot password*) can edit, comment, post in Discussions, use message walls, watchlists and notifications.

- Repository: <https://github.com/softuxyz/fanfront> (MIT)
- Website: <https://fanfront.softu.xyz>, from a separate repo (`softuxyz/fanfront-site`, a plain static site)
- Stack: SvelteKit 3 with Svelte 5 (runes), Vite 8, TypeScript, `adapter-node`. Runtime dependencies are only `node-html-parser` and `tough-cookie`.
- Node 22.17 or newer (SvelteKit 3 requires it).

## Who uses it

- **People running their own instance** on a laptop, home server, VPS or a platform like Fly.io or Render, usually for themselves or a small group. Most are not developers: setup and errors must be explained in plain words.
- **Readers** of an instance, who may never know what FanFront is. The UI should feel like a calm, fast wiki reader.
- **Editors** who want a lighter editing experience than Fandom's.

## Principles

These decide most design questions. When a change conflicts with one, raise it rather than quietly working around it.

1. **Content first, nothing in the way.** No ads, pop-ups, modals or anything that delays reading. Features earn their place by helping someone read or edit.
2. **No Fandom JavaScript, ever.** FanFront re-implements the widgets that matter (tabbers, collapsibles, infoboxes, navboxes) in its own code. If a wiki needs Fandom's scripts for something minor, it degrades gracefully.
3. **Private by default.** No trackers, no analytics, `Referrer-Policy: no-referrer`. Visitors' sessions are in server memory only. Outbound requests the server makes on its own (the update check, the indie-wiki list in CI) send nothing about users.
4. **Independent wikis come first.** Where a community has moved off Fandom (from Indie Wiki Buddy's list), FanFront points readers there or redirects them. It must not compete with those wikis.
5. **Self-hosting must stay simple.** One Node process or one Docker container, no database, configured by a handful of environment variables, all optional. Don't add infrastructure (Redis, a database, a build service) without a very good reason.
6. **Respect Fandom's servers and the wikis' licences.** Content belongs to its authors (usually CC BY-SA). Cache sensibly, identify ourselves with a User-Agent, and never hammer the API.
7. **URLs mirror Fandom's.** `/<wiki>/wiki/<Title>` corresponds to `https://<wiki>.fandom.com/wiki/<Title>` so people can swap the domain in a link they have.

## Not goals

- A static or client-only build: the server is required (cookies, CORS, HTML cleaning). See the README FAQ.
- A general MediaWiki client for non-Fandom wikis. Independent wikis are linked to, not proxied.
- Replicating every Fandom feature. Rare admin tools can link out to Fandom.

## Main features (where to find them)

| Feature | Code |
| --- | --- |
| Wiki search across Fandom | `src/routes/+page.*`, `src/lib/server/wikisearch.ts` |
| Article reading, talk, categories | `src/routes/[wiki]/wiki/[...title]/`, `src/lib/components/WikiContent.svelte` |
| Editing, preview, diffs, undo | `src/routes/[wiki]/edit/`, `diff/`, `undo/`, `api/preview/` |
| Page tools (move, delete, protect, purge, upload, info, links) | `src/routes/[wiki]/<tool>/`, `src/lib/server/pagetools.ts`, `upload.ts` |
| Discussions, article comments, message walls | `src/routes/[wiki]/f/`, `wall/`, `src/lib/server/discussions.ts`, `comments.ts`, `walls.ts` |
| Login, sessions | `src/routes/[wiki]/login/`, `src/lib/server/session.ts`, `mw.ts` |
| Special pages | `src/routes/[wiki]/special/`, `src/lib/special.ts` |
| Independent-wiki banner and redirect | `src/lib/indie.ts`, `src/lib/server/indie/`, `src/lib/components/IndieBanner.svelte` |
| Out-of-date warning | `src/lib/server/updates.ts`, `src/lib/components/UpdateBanner.svelte` |
