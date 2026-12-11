<p align="center">
  <img src="src/lib/assets/favicon.svg" width="72" alt="" />
</p>

<h1 align="center">FanFront</h1>

<p align="center">
  <strong>Every Fandom wiki. None of the clutter.</strong><br />
  A self-hosted front end for Fandom wikis. Search any of them, read without ads or pop-ups, and edit with a live preview.
</p>

<p align="center">
  <a href="https://fanfront.softu.xyz"><strong>Website</strong></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/self-hosting.md">Self-hosting guide</a> ·
  <a href="#features">Features</a> ·
  <a href="#faq">FAQ</a>
</p>

<p align="center">
  <a href="https://fanfront.softu.xyz/assets/intro.mp4"><img src="https://raw.githubusercontent.com/softuxyz/fanfront-site/main/assets/intro-preview.webp" alt="FanFront's 30-second intro: pop-ups pile onto a wiki page, then FanFront searches, reads and edits it cleanly" width="860" /></a><br />
  <sub>Click to watch with sound</sub>
</p>

<p align="center">
  <img src="docs/screenshots/article.png" alt="The Minecraft wiki's Creeper article in FanFront" width="860" />
</p>

FanFront talks to Fandom through its public MediaWiki API and renders the pages itself. That means no ads, no autoplay videos, no cookie walls and no "are you a kid or a teacher?" prompts. Just the article, a table of contents and a dark mode. Because it runs on your own server, you can also log in and edit, comment and post in Discussions.

> FanFront is an independent project. It is not made by, endorsed by or affiliated with Fandom. Wiki content belongs to its authors and is shown under the wiki's license (usually CC BY-SA).

## Screenshots

| Find any wiki | Edit with a live preview |
| --- | --- |
| ![Wiki search results for "minecraft"](docs/screenshots/search.png) | ![The section editor](docs/screenshots/editor.png) |
| **Dark mode** | **On your phone** |
| ![An article in dark mode](docs/screenshots/article-dark.png) | <img src="docs/screenshots/mobile.png" alt="An article on a phone" width="260" /> |

## Features

- **Independent wikis first.** Many communities have left Fandom, like the [Minecraft Wiki](https://minecraft.wiki). When a wiki has an independent or official home, FanFront points you there, or takes you straight there if you prefer. The list comes from [Indie Wiki Buddy](https://github.com/IndieWikiBuddy/indie-wiki-buddy).
- **Search all of Fandom.** Type a name and get live results from Fandom's wiki directory, in any language. You can also paste any Fandom link.
- **Read:** articles, talk pages, categories, file pages, search inside a wiki, random page, recent changes, history and diffs. Tabbers, collapsible sections and infoboxes work without Fandom's scripts.
- **Edit:** whole pages or one section, new talk topics, preview and "show changes", undo, rollback and restoring old versions. Ctrl+S saves, and the editor warns before you leave with unsaved changes.
- **Page tools:** what links here, page info, purge, move, delete, protect and upload (where your account is allowed to).
- **Community:** Discussions, article comments and message walls.
- **You:** profiles, contributions, blog posts, watchlist and notifications.
- **Special pages:** all pages, new pages, categories, logs, files, users and maintenance reports. `Special:` links redirect to these.
- **Comfort:** light and dark themes, a sticky table of contents, a layout that works on phones, and "continue reading" on the home page.
- **Private by default:** no trackers, no analytics, and no referrer sent to Fandom's image server. Your login is held only in the server's memory.
- **Knows when it's out of date.** A banner tells you when a newer FanFront is out. The server checks GitHub every few hours, sending only its version, and `UPDATE_CHECK=off` turns that off.

## Quick start

You need **Node.js 20.19 or newer**.

```bash
git clone https://github.com/softuxyz/fanfront.git
cd fanfront
npm install
npm run dev
```

Open <http://localhost:5173>.

To run a production build:

```bash
npm run build
npm start          # http://localhost:3000
```

Or with Docker:

```bash
docker compose up -d   # http://localhost:3000
```

For running it on a home server, a VPS or behind your own domain with HTTPS, see the **[self-hosting guide](docs/self-hosting.md)**.

## Using it

- Open a wiki by name (`minecraft`), with a language (`minecraft.de`), or by pasting a Fandom link on the home page.
- URLs mirror Fandom's, so you can swap the domain in a link you already have: `/minecraft/wiki/Creeper`, `/minecraft/edit/Creeper?section=2`, `/minecraft/history/Creeper`, `/minecraft/recent`, `/minecraft/search?q=…`.

### Logging in to edit

Fandom doesn't let third-party apps use your normal password, so you log in with a **bot password**. It's a separate password that only has the rights you give it, and you can revoke it at any time.

1. Sign in on fandom.com and open `Special:BotPasswords` (for example <https://community.fandom.com/wiki/Special:BotPasswords>).
2. Create a bot called `fanfront`. Tick **Basic rights**, **Edit existing pages** and **Create, edit, and move pages**. Add others if you need them, such as upload or delete.
3. On FanFront's **Log in** page, enter `YourName@fanfront` and the password Fandom generated.

The bot password stays in the server's memory and is never written to disk. Restarting the server logs everyone out. While you're logged in, every edit is sent with `assert=user`, so an edit is never saved anonymously by mistake.

Writes to Fandom's newer services (Discussions, comments, walls and notifications) only work if Fandom accepts the bot-password session. If it doesn't, the page shows Fandom's error.

## How it works

```
your browser ──▶ FanFront (SvelteKit on Node) ──▶ <wiki>.fandom.com/api.php
                                               └─▶ services.fandom.com (wiki search, Discussions…)
```

The server fetches pages from the API, strips scripts and ads out of the HTML, rewrites links to stay inside FanFront, and sends you a clean page. Images load straight from Fandom's CDN without a referrer. Each visitor gets their own cookie jar on the server, which is why logging in works.

| Path | What it does |
| --- | --- |
| `src/lib/server/mw.ts` | MediaWiki API client: cookie jar, login, site info cache |
| `src/lib/server/rewrite.ts` | Cleans article HTML: removes scripts and ads, fixes lazy images, rewrites links, adds section edit links |
| `src/lib/server/session.ts` | In-memory sessions |
| `src/lib/server/wikisearch.ts` | Search across all of Fandom's wikis |
| `src/lib/server/indie/` | Fandom wikis that moved elsewhere, from Indie Wiki Buddy. A weekly workflow opens a PR when the list changes; run `node scripts/update-indie-wikis.mjs` to refresh it by hand |
| `src/lib/server/discussions.ts`, `comments.ts`, `walls.ts` | Fandom's social features |
| `src/lib/components/WikiContent.svelte` | Renders article HTML and runs tabbers and collapsibles |
| `src/lib/wiki-content.css` | Styling for wiki content: infoboxes, tables, galleries… |
| `src/routes/[wiki]/…` | Article, edit, history, diff, search, Discussions, tools and so on |

Built with [SvelteKit](https://svelte.dev/docs/kit) and Svelte 5, using `adapter-node`.

## FAQ

**Can I host it on GitHub Pages, Netlify static hosting or another static host?**
No. FanFront needs a small server. Browsers block most direct calls to Fandom from other sites, logging in needs a server-side cookie jar, and pages are cleaned up on the server. Any place that runs Node.js or a Docker container works: a Raspberry Pi, a VPS, or a host such as Fly.io, Render or Railway. The [self-hosting guide](docs/self-hosting.md) covers these.

**Is it safe to make my instance public?**
It works, but think about it first. Every page anyone loads is fetched from Fandom by *your* server, so heavy traffic counts against your server's IP address. Logins are per visitor, so strangers can't use your account. For a personal instance, put it behind a password or a VPN. The guide shows how.

**Why do I get logged out after a restart?**
Sessions live in memory on purpose, so your bot password never touches the disk. Log in again, which takes a few seconds.

**Some wiki looks off.**
Wikis use lots of custom templates and CSS. FanFront covers the common ones (infoboxes, tabbers, collapsibles, navboxes), but some wiki-specific widgets need Fandom's JavaScript, which FanFront deliberately doesn't run. Please open an issue with a link.

## Development

```bash
npm run dev        # dev server with hot reload
npm run check      # type-check Svelte and TypeScript
npm run build      # production build into build/
```

Issues and pull requests are welcome. Please run `npm run check` before opening a PR.

Working with an AI coding agent? [`AGENTS.md`](AGENTS.md) and [`docs/agents/`](docs/agents/README.md) explain the project, its conventions and how to contribute. `CLAUDE.md` and `GEMINI.md` point there too.

## License

[MIT](LICENSE). The list of independent wikis in `src/lib/server/indie/wikis.json` comes from [Indie Wiki Buddy](https://github.com/IndieWikiBuddy/indie-wiki-buddy) by Kevin Payravi, also under the MIT license ([copy](src/lib/server/indie/LICENSE-indie-wiki-buddy)). Wiki content shown by FanFront is not covered by this license. It belongs to its authors under each wiki's own license.
