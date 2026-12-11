# FanFront: guide for AI coding agents

This folder is for AI coding agents (Claude Code, Codex, Gemini CLI, Antigravity, Cursor, Copilot and others) and for people who want the short version. The files in the repository root (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`) all point here.

Read these before changing anything:

| File | What's in it |
| --- | --- |
| [project.md](project.md) | What FanFront is, who it's for, and the principles that decide most questions |
| [architecture.md](architecture.md) | How a request flows, where everything lives, and the main modules |
| [conventions.md](conventions.md) | Code style, Svelte and SvelteKit patterns, security rules, writing style for UI text and docs |
| [contributing.md](contributing.md) | Setup, the change workflow, how to verify, commits and pull requests |
| [gotchas.md](gotchas.md) | Things that have already bitten someone: Fandom API quirks, SvelteKit 3 and Vite 8 details |
| [roadmap.md](roadmap.md) | Work that would help the project most, roughly in priority order |

## The rules that matter most

1. **Never run Fandom's JavaScript or let wiki HTML through unsanitized.** All article HTML goes through `rewriteHtml` in `src/lib/server/rewrite.ts`.
2. **Privacy is a feature.** No trackers, analytics or third-party requests from the browser beyond Fandom's image CDN (with `no-referrer`). Bot passwords stay in server memory and are never written to disk or logs.
3. **Run `npm run check` and `npm run build` before you say you're done.** CI runs the same checks on every push and PR. There's no unit-test suite yet, so also load the pages you changed in the dev server.
4. **Keep the docs true.** A change to behaviour, settings or file layout updates `README.md`, `docs/self-hosting.md`, `.env.example` and this folder in the same commit.
5. **Small, focused changes.** Don't reformat files you aren't changing, and don't add dependencies without a clear reason.
