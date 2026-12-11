# Architecture

```
browser ──▶ FanFront (SvelteKit on Node, adapter-node)
              ├─▶ https://<wiki>.fandom.com[/<lang>]/api.php     MediaWiki API (read, edit, login)
              ├─▶ https://<wiki>.fandom.com/wikia.php            Fandom "Nirvana" controllers (Discussions, comments, walls)
              ├─▶ https://services.fandom.com/…                  wiki search, notifications
              └─▶ https://api.github.com/…                       update check (every 6 hours, no user data)
browser ──▶ static.wikia.nocookie.net (images, no referrer)
```

Everything Fandom-related is fetched **on the server**. The browser only talks to FanFront and Fandom's image CDN.

## Wiki ids and URLs

A wiki is identified by its Fandom subdomain plus an optional language: `minecraft` → `https://minecraft.fandom.com`, `minecraft.de` → `https://minecraft.fandom.com/de`. The helpers live in `src/lib/wiki.ts` (`isWikiId`, `wikiOrigin`, `pageUrl`, `editUrl`, `titleToPath`, `resolveInput`, `titleInfo`). Always build links with these helpers; never concatenate titles into URLs by hand.

Routes mirror Fandom's: `/<wiki>/wiki/<Title>`, `/<wiki>/edit/<Title>?section=2`, `/<wiki>/history/<Title>`, `/<wiki>/recent`, `/<wiki>/search?q=…`, `/<wiki>/f` (Discussions), and so on. `Special:` titles redirect to FanFront routes via `specialRoute` in `src/lib/special.ts`.

## Request flow for an article

1. `src/hooks.server.ts` attaches the visitor's session (`locals.session`) from the `ff_sid` cookie and sets `Referrer-Policy: no-referrer`. Its `init` hook starts the update check.
2. `src/routes/+layout.server.ts` returns the version and any update info (for `UpdateBanner`).
3. `src/routes/[wiki]/+layout.server.ts`:
   - redirects to the independent wiki first if the visitor chose redirect mode (no Fandom request is made);
   - loads cached site info (`siteInfo`, 1-hour cache): name, logo, main page, namespaces, direction;
   - for logged-in sessions, makes sure the login is live on this wiki once (`ensureLogin`).
4. `src/routes/[wiki]/wiki/[...title]/+page.server.ts` calls `action=parse` and passes the HTML to `rewriteHtml`, which strips scripts, iframes and ads, removes `on*` handlers and `javascript:` URLs, un-lazies images, rewrites Fandom links to FanFront routes and adds section edit links.
5. `WikiContent.svelte` renders that HTML and wires up tabbers and collapsibles with FanFront's own code. Styling for wiki content is in `src/lib/wiki-content.css`.

## Server modules (`src/lib/server/`)

Code here runs only on the server. SvelteKit refuses to bundle it into the browser.

| Module | Role |
| --- | --- |
| `mw.ts` | `MW` class: MediaWiki API client per wiki with the session's cookie jar; `get`, `post`, `token`, `login`, `ensureLogin`, `nirvana` for `wikia.php`. `ApiError` (with a `code`) and `rethrow` (turns it into a 404 or 502). `siteInfo` cache. |
| `rewrite.ts` | `rewriteHtml` (sanitize and rewrite article HTML) and `cleanSnippet` |
| `session.ts` | In-memory sessions: id → cookie jar, bot-password creds, verified wikis. Two-week idle expiry. Restart logs everyone out by design. |
| `pagetools.ts` | Shared write helper (`write`), rights lookup, friendly error messages |
| `users.ts` | Profiles, `withLogin` (retry once after re-login), watchlist |
| `discussions.ts`, `comments.ts`, `walls.ts`, `notifications.ts` | Fandom's social features through Nirvana and services.fandom.com |
| `upload.ts` | File uploads (multipart to the API) |
| `wikisearch.ts` | Search across all Fandom wikis |
| `indie/` | `wikis.json` (from Indie Wiki Buddy, MIT, refreshed weekly by CI) and lookup helpers |
| `updates.ts` | Compares the build commit with GitHub and caches the result |

Shared client and server helpers live in `src/lib/` (`wiki.ts`, `special.ts`, `indie.ts`). Components are in `src/lib/components/`.

## State and caching

- **No database.** Sessions, site info and the update status are in-process `Map`s or variables. Running several instances behind a load balancer breaks logins; document rather than fix unless asked.
- **Visitor preferences** are cookies (`ff_indie`) or `localStorage` (`ff-theme`, `ff-recent`, `ff-update-dismissed`, `ff-indie-hide:<wiki>`).
- **Build metadata**: `vite.config.ts` defines `__FANFRONT_COMMIT__` and `__FANFRONT_BUILT__` (declared in `src/app.d.ts`).

## Automation

- `.github/workflows/update-indie-wikis.yml`: weekly, runs `scripts/update-indie-wikis.mjs` and opens a pull request when the list of independent wikis changes. Review those PRs: they decide where readers get redirected.
- `.github/workflows/ci.yml`: on every push to `main` and every pull request, runs `npm run check -- --fail-on-warnings` and `npm run build` on Node 20.19 and 24, starts the built server and requests the home page, and builds the Docker image.
