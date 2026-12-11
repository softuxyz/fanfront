# Copilot instructions

FanFront is a self-hosted, ad-free front end for Fandom wikis (SvelteKit 3, Svelte 5 runes, TypeScript, Node, no database).

Follow [`AGENTS.md`](../AGENTS.md) in the repository root and the full guide in [`docs/agents/`](../docs/agents/README.md). In short:

- Sanitize all wiki HTML with `rewriteHtml` before rendering; never run Fandom's JavaScript.
- No trackers or third-party scripts; never log or persist bot passwords or cookies.
- Import from `src/lib` as `#lib/<path>.ts`; server-only code in `src/lib/server/`; Svelte 5 runes only.
- `npm run check` (0 errors, 0 warnings) and `npm run build` must pass.
- Update `README.md`, `docs/self-hosting.md`, `.env.example` and `docs/agents/` when behaviour or settings change.
