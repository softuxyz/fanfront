# Roadmap

Work that would help FanFront most, roughly in priority order. These are suggestions, not commitments: check with the maintainer before starting something large, and keep [project.md](project.md)'s principles in mind.

## 1. Safety net

- **CI for pull requests**: a workflow that runs `npm ci`, `npm run check` and `npm run build` on every push and PR. Cheap and catches most breakage.
- **Unit tests with Vitest** for the pure functions that carry the most risk:
  - `rewriteHtml`: scripts, iframes and `on*` attributes removed, `javascript:` URLs dropped, links mapped, section edit links;
  - `resolveInput`, `titleToPath`, `titleInfo`, `isWikiId` in `wiki.ts`;
  - `specialRoute`;
  - `indieUrl` and the entry validation in the update script.
  Use saved HTML fixtures; tests must not call Fandom.
- **Formatter config** (Prettier with `prettier-plugin-svelte`, tabs, single quotes) that matches today's style, applied in one dedicated commit.

## 2. Being a good citizen on public instances

- **Response caching** for anonymous `parse` results (a small in-memory LRU with a TTL of a few minutes) to cut load on Fandom and speed up popular pages.
- **Rate limiting** per IP for anonymous visitors, configurable, off by default for personal instances.
- **A `/healthz` endpoint** instead of the Docker health check fetching `robots.txt`.

## 3. Easier self-hosting

- **Publish a Docker image** to GHCR from CI (`ghcr.io/softuxyz/fanfront:latest` and per-commit tags), passing `FANFRONT_COMMIT` as a build arg, so people can run it without building. `compose.yaml` already mentions this.
- **Tagged releases** with short notes. The update banner could then say "version X is out" and link to its notes instead of a commit compare.
- Optional **instance password** (HTTP basic auth or a simple login page) built in, since the docs recommend putting public instances behind one.

## 4. Reading experience

- Support more wiki widgets without Fandom's JS: portable infobox variants, image maps, sortable tables, `mw-collapsible` edge cases. Collect broken examples in issues first.
- Optional, sanitized **per-wiki CSS** (`MediaWiki:Common.css` filtered to safe properties) so wikis look closer to their intended design.
- **Search within an independent wiki** from the banner, for non-MediaWiki destinations.
- Accessibility pass: keyboard navigation of tabbers and menus, focus styles, contrast in both themes.

## 5. Nice to have

- Translations of the UI.
- Reading lists or offline saving.
- Opt-in persistent sessions (encrypted at rest) for people who restart often. This touches the "bot password never hits disk" promise, so it must stay opt-in and clearly documented.
