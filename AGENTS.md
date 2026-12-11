# AGENTS.md

Instructions for AI coding agents working on FanFront (Codex, Antigravity, Cursor, Copilot, Jules, Zed and any tool that reads `AGENTS.md`). `CLAUDE.md` and `GEMINI.md` import this file.

FanFront is a self-hosted, ad-free front end for Fandom wikis: SvelteKit 3 + Svelte 5 (runes) + TypeScript on Node, no database. The server fetches pages from Fandom's MediaWiki API, sanitizes them and renders them itself.

## Read first

The full guide is in [`docs/agents/`](docs/agents/README.md). Read it before changing code:

- [`docs/agents/project.md`](docs/agents/project.md): what FanFront is and the principles behind decisions
- [`docs/agents/architecture.md`](docs/agents/architecture.md): request flow, where everything lives
- [`docs/agents/conventions.md`](docs/agents/conventions.md): code style, SvelteKit patterns, security rules, writing style
- [`docs/agents/contributing.md`](docs/agents/contributing.md): workflow, verification, commits and PRs
- [`docs/agents/gotchas.md`](docs/agents/gotchas.md): known traps in Fandom's API, SvelteKit 3 and Vite 8
- [`docs/agents/roadmap.md`](docs/agents/roadmap.md): what would help the project most

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # must report 0 errors, 0 warnings
npm run build      # must succeed
```

Node 22.17+. CI (`.github/workflows/ci.yml`) runs the check and build on every push and PR. There is no unit-test suite yet: also load the pages you changed in the dev server.

## Non-negotiables

1. All wiki HTML goes through `rewriteHtml` (`src/lib/server/rewrite.ts`) before `{@html}`. Never run Fandom's JavaScript.
2. No trackers, analytics or third-party scripts. Bot passwords and session cookies stay in server memory: never log or persist them.
3. Import from `src/lib` as `#lib/<path>.ts`; server-only code lives in `src/lib/server/`; Svelte 5 runes only.
4. Behaviour, settings or file-layout changes update `README.md`, `docs/self-hosting.md`, `.env.example` and `docs/agents/` in the same change.
5. Keep changes focused. Don't reformat untouched code or add dependencies without a reason.
