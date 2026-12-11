# Gotchas

Things that have caused bugs or confusion before. Add to this list when you hit a new one.

## SvelteKit 3 and Vite 8

- **External redirects must opt in**: `redirect(307, 'https://…', { external: true })`. Without it SvelteKit throws `redirect_external_not_allowed` and the page returns 500.
- **`$env/dynamic/private` doesn't resolve** in this project's type-check setup. Use `process.env` in server modules.
- **Vite's dev-server lock**: a second `vite dev` in the same folder refuses to start ("Found another Vite dev process"). Stop the other one, or pass `--bypass-lock` for a deliberate second instance.
- **Changing `vite.config.ts` restarts the dev server.** `__FANFRONT_COMMIT__` is computed when the server starts, not on every commit.
- Layout loads re-run only when something they read changes. Reading `url`, `params.title` or a cookie in `[wiki]/+layout.server.ts` makes it re-run on every navigation; that's acceptable there but keep it cheap (no extra Fandom calls).

## Fandom and MediaWiki

- **Missing wikis redirect**: `api.php` on a nonexistent or moved wiki answers with a 3xx, 404 or 410, which `MW` turns into `ApiError('nowiki')` and a 404 page.
- **Lazy images**: real image URLs are in `data-src`; `rewriteHtml` moves them to `src`. Images must keep `referrerpolicy="no-referrer"`.
- **Section edit links**: only sections with a numeric `index` belong to the page itself. Sections transcluded from templates (`T-1`) can't be edited by number.
- **Nirvana (`wikia.php`) errors**: a disabled feature answers `ControllerNotFoundException`, or a bare `NotFoundException` with no details. `MW.nirvana` maps both to `ApiError('disabled')`.
- **Logins can silently expire.** Call `ensureLogin` (layouts do this once per wiki) or wrap calls in `withLogin`, which re-logs in and retries once.
- **Writes to Discussions, comments, walls and notifications** only work if Fandom accepts the bot-password session. If it doesn't, show Fandom's error; don't try to work around it.
- `siteinfo`'s `logo` is often a placeholder; the real wordmark is `File:Site-logo.png` (`siteInfo` handles it).
- Titles use underscores in URLs and spaces in the API. Use `titleToPath` / `pathToTitle`.

## Independent wikis

- `wikis.json` maps FanFront wiki ids to destinations. Some destinations aren't MediaWiki (DokuWiki, MoinMoin); `indieUrl` sends those to the site's home page instead of a guessed article URL.
- Some content paths contain a query (`/index.php?title=`). `indieUrl` appends the encoded title directly after the content path, which handles that.
- Indie Wiki Buddy tags only some entries `official`. The banner says "an independent wiki" otherwise, even for well-known ones like minecraft.wiki.

## Update check

- Uses GitHub's compare API `compare/<build>...main`. **The number of commits the instance is missing is `ahead_by`**, not `behind_by`.
- Commits that touch only docs, Markdown, `.github/`, `scripts/` or `LICENSE` don't trigger the banner.
- The first page after a restart never shows the banner: the check runs in the background.
- Docker builds have no `git` binary and no `.git/objects`; `vite.config.ts` reads `.git/HEAD` and refs directly. `FANFRONT_COMMIT` overrides it.
