# Contributing

## Setup

```bash
npm install
npm run dev        # http://localhost:5173, hot reload
```

Requires Node 20.19+. `.npmrc` sets `engine-strict=true`, so older Node versions fail at install.

No account or API key is needed to read. To test editing you need a Fandom account and a bot password (see the README, "Logging in to edit"). Never use or ask for a real user's main Fandom password.

## Making a change

1. **Understand the area first.** Read the route and server module you're touching, and [architecture.md](architecture.md). Look for an existing helper before writing a new one (`#lib/wiki.ts`, `pagetools.ts`, `users.ts`).
2. **Keep the change focused.** One feature or fix per commit or pull request. No drive-by reformatting or dependency bumps.
3. **Update docs in the same change** when behaviour, settings, routes or file layout change: `README.md` (features, "How it works" table), `docs/self-hosting.md` (settings, troubleshooting), `.env.example`, and `docs/agents/`.
4. **Verify** (below).

## Verifying

CI (`.github/workflows/ci.yml`) type-checks, builds and smoke-tests every push and pull request, and builds the Docker image. There is no unit-test suite yet. Before calling a change done, run the same checks locally:

```bash
npm run check      # svelte-check + TypeScript: must report 0 errors and 0 warnings
npm run build      # production build must succeed
```

Then load what you changed in the dev server and look at it, in light and dark mode, and at phone width if it's UI. Good pages to try:

| Page | Exercises |
| --- | --- |
| `/minecraft/wiki/Creeper` | Infobox, tabber, gallery, TOC, independent-wiki banner |
| `/starwars/wiki/Yoda` | Large article, no independent wiki |
| `/minecraft.de` | Language wiki ids |
| `/onepiece/wiki/Category:Characters` | Category listing |
| `/onepiece/history/Monkey_D._Luffy`, `/onepiece/diff?…` | History and diffs |
| `/onepiece/f` | Discussions |
| `/?q=zelda` | Wiki search |
| `/doesnotexist12345` | The "wiki does not exist" error |

When you can't verify something (for example a write that needs a logged-in account), say so explicitly in your summary or PR.

For server-side changes, `curl` against the dev server is quick: `curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://localhost:5173/<path>`.

## Commits

- Imperative, sentence-case subject that says what the change does for users, no trailing period, about 72 characters max. Examples from history: "Link the FanFront website in the README", "Embed a looping intro preview hosted in the site repo".
- A body when the reason or the moving parts aren't obvious: what changed and why, wrapped at about 72 characters.
- Don't commit `.env`, `build/`, `.svelte-kit/`, `brag-output/` or `.claude/` (all ignored).

## Pull requests

- CI must be green before merging.
- Describe what changed for users, how you verified it, and anything you couldn't verify.
- Screenshots for UI changes (light and dark).
- PRs from the weekly "Update independent wikis" workflow change only `src/lib/server/indie/wikis.json`. Skim the diff for unexpected destinations before merging.

## Data and scripts

- `node scripts/update-indie-wikis.mjs`: refresh the independent-wiki list by hand. It validates entries, refuses to write a suspiciously short list, and leaves the file alone when nothing changed.

## Releasing

There are no tagged releases. Instances track `main`. Anything merged to `main` that touches code (not only docs) makes every instance show the "out of date" banner within about 6 hours, so don't merge half-finished work to `main`.
