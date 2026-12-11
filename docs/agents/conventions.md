# Conventions

Match the code around you. When in doubt, copy the pattern of a neighbouring route or module.

## Formatting

- Tabs for indentation, single quotes, semicolons, trailing commas off in most places, lines up to about 120 characters. There is no Prettier or ESLint config yet: follow the existing style by hand and don't reformat files you aren't otherwise changing.
- Svelte components: `<script lang="ts">` first, then markup, then a scoped `<style>`.

## TypeScript and imports

- Strict TypeScript. `npm run check` must pass with **0 errors and 0 warnings**.
- Import from `src/lib` with the `#lib/...` alias **and the `.ts` extension**: `import { MW } from '#lib/server/mw.ts';`. The alias is defined in `package.json` `imports`.
- Server-only code goes under `src/lib/server/` so SvelteKit keeps it out of the browser bundle. Types from server modules may be imported into components with `import type`.
- Read environment variables with `process.env` in server modules (see `updates.ts`, `indie/index.ts`). Document every new variable in `.env.example` and the table in `docs/self-hosting.md`.

## Svelte 5 and SvelteKit

- Runes only: `$props()`, `$state`, `$derived`, `$effect`. No `export let`, no `$:`, no stores for new code. Read page state from `$app/state` (`page`, `navigating`), not `$app/stores`.
- Load data in `+page.server.ts` / `+layout.server.ts`. Wrap Fandom calls in `try { … } catch (e) { rethrow(e); }` (or `.catch(rethrow)`) so API errors become proper HTTP errors.
- Mutations use form actions (`export const actions`) so they work without JavaScript, with progressive enhancement on top. Small JSON endpoints live under `src/routes/[wiki]/api/`.
- Logged-in writes: build `new MW(params.wiki, locals.session)`. Edits are sent with `assert=user` when logged in, so they are never saved anonymously by mistake. Keep that.
- Redirects to another site need `redirect(status, url, { external: true })` in SvelteKit 3.
- Links inside the app use `pageUrl` / `editUrl` / `userUrl` etc. from `#lib/wiki.ts`.

## Security rules

- Wiki HTML is untrusted. It reaches `{@html}` only after `rewriteHtml` (articles) or the dedicated renderers (`comments.ts`, Discussions `RichText`). Never `{@html}` anything else from Fandom or from users.
- External links from wiki content open with `target="_blank" rel="noopener noreferrer"`.
- Never log or persist bot passwords, cookies or session ids. Never add analytics, fonts or scripts from third-party hosts.
- Validate redirect targets: only same-site paths (see `src/routes/settings/indie/+server.ts`), or URLs built from vetted data (`indieUrl`).
- Data that arrives automatically (like Indie Wiki Buddy's list) is validated before use (`scripts/update-indie-wikis.mjs`).

## UI and writing style

FanFront's users are mostly not developers. The README, docs and UI share one voice:

- Short, plain sentences. Say what happens and what to do: "That doesn't look like a Fandom wiki name or link." rather than "Invalid input".
- No jargon in the UI. Explain a setting by its effect.
- Sentence case for headings and buttons ("Log in", "Recent changes").
- Errors from Fandom are shown as Fandom gives them, prefixed with what FanFront was trying to do when that helps.
- Use the CSS variables in `src/app.css` (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--accent-soft`, `--border`, `--radius`…) so light and dark themes both work. Check both.
- Layouts must work on a phone (about 375px wide). The wiki header collapses below 820px.

## Comments

Explain *why*, not what: a Fandom quirk, a security reason, a non-obvious constraint. Module headers say what the module is for. Keep them short.
