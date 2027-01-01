# Alephgrid website

Public site: landing, install, releases, docs and blog. Astro + [Starlight](https://starlight.astro.build/)
(docs + blog chrome) with custom landing pages. The product itself,
its browser client included, is in [alephgrid/alephgrid](https://github.com/alephgrid/alephgrid).

## Develop

Requires Node.js 22.23.4 or newer (Astro 7 refuses to start on older versions). Cloudflare
Workers Builds' default Node (24.x) already satisfies this.

```bash
npm ci
npm run dev        # http://localhost:4321/
npm run build      # runs the tests, then writes dist/
npm run preview
```

## Deployment and the custom domain

Hosting is **Cloudflare Workers static assets** (`wrangler.jsonc`), with one small Worker script for `/mcp`.

- **By hand:** `npm ci && npm run build && npx wrangler deploy`. This uploads `dist/` to the Worker
  `alephgrid-site`, which serves <https://alephgrid.dev> (the domain is set on the Worker in the
  Cloudflare dashboard, not here).
- **On a push, if wanted:** Workers & Pages → the Worker → Settings → Builds → connect this
  repository, root directory `/`, build command `npm ci && npm run build`, deploy command
  `npx wrangler deploy`, no watch paths.
- `SITE_URL` changes the address in links and the sitemap, for previews.
- `SITE_BASE` defaults to `/`; set it only for a host that serves under a subpath (e.g. a
  GitHub Pages project site). Every internal link is base-relative either way.

## What protects `/install.sh`

People run this file as they get it, so a wrong one does real harm.

- **The build runs the tests first.** `npm run build` is `npm test`, then `astro build`. When a test fails, nothing is
  built, so nothing is deployed. The tests need no network. They do need `sh`, `tar` and `gzip`. Do not use
  `npx astro build` for a deploy: it leaves the tests out.
- **Before a release, look into each archive.** `tar -tzf FILE` must list one folder with exactly six files: `alephgrid`,
  `CHANGELOG.md`, `LICENSE`, `NOTICE`, `README.md` and `THIRD-PARTY-NOTICES.md`. The script refuses anything else. When
  the archives change on purpose, change `files` in `src/install/install.sh` too.
- **The data is checked again** when the script is written: a missing file, a wrong address, something that is not a
  SHA-256, or a pre-release stops the build. `ALLOW_PRERELEASE_DATA=1` allows a pre-release for a look on your own
  computer. Never set it where the site is deployed.
- **The script checks the program** with the SHA-256 written into it. That protects against a changed file on GitHub. It
  does not protect against a changed website: whoever can push to `main` or deploy can change what people run.
- **Everybody can read it.** The pages link to it with "Read the script", and it is served as plain text.
- **After a deploy, compare it** with the one built from the same commit. This prints nothing when they are the same:

  ```bash
  npm run build && curl -fsS https://alephgrid.dev/install.sh | cmp - dist/install.sh
  ```

## Honesty rules

- `src/data/releases.json` is the single source of truth for install/download UI. A channel shows
  as ready **only** when `published: true` with real artifacts; never make a channel look ready by
  editing page copy.
- After a release is public, run `node scripts/release-data.mjs`. The top of the file shows how, and where the sums, the
  sizes and the image digest come from. A build stops while the data is a pre-release or has a placeholder. To look at
  such data on your own computer: `ALLOW_PRERELEASE_DATA=1 npm run build`. Never set that where the site is deployed.
- No fabricated stats, logos, sponsor lists or benchmark counters. Pictures are captures of
  the real app in `src/assets/home/` and `src/assets/docs/`. A picture of unreleased work carries the `Preview` mark,
  which is explained once under the hero buttons. Drop the mark when the version ships.
- The support page carries no payment link until a verified funding recipient exists.

## Content layout

- `src/pages/*.astro` — landing, download, install, releases, contribute, support (marketing chrome).
- `src/content/docs/docs/**` — documentation (Starlight chrome, sidebar in `astro.config.mjs`).
- `src/content/docs/blog/**` — blog posts (starlight-blog; add `title`, `date`, `authors`, `excerpt`).
- `src/components/` — header, footer and code boxes used by every page; `docs/` holds the Starlight
  overrides (header, theme, page frame, phone menu).
- Pictures in the docs: `Figure.astro` and `Clip.astro` in `src/components/docs/`, used from an `.mdx`
  page by the name of the capture. Both need alt text. They show the app at its own size, never larger.
- `src/data/sidebar.mjs` — the docs sidebar. A new docs page must be listed here, or the build stops.
- `src/pages/download.astro` — the download page. `src/lib/detect.mjs` works out the visitor's system in the browser,
  and `npm test` checks it. `src/lib/downloads.mjs` reads the files from `releases.json`: the Windows part appears
  when the data has a Windows file. Until then it points to `next` in the same file.
- `src/install/install.sh` — the installer that the site serves at `/install.sh`. `src/integrations/install-script.mjs`
  writes the version, the addresses and the checksums from `releases.json` into it when the site is built. `npm test`
  runs it with made-up archives, never with a download.
- Homebrew in `releases.json` has a `version` of its own, because the tap is updated by hand after a release. Until that
  is changed too, the pages say which version Homebrew still installs.
- `src/data/pages.mjs` — titles and descriptions of the marketing pages.
- Styles: `src/styles/tokens.css` (colours, fonts, spacing), `chrome.css` (header and footer),
  `site.css` (marketing pages), `custom.css` (docs and blog). Black and white with one emerald
  accent. Dark by default; the docs also offer light.
- Fonts: Geist and Geist Mono in `src/fonts/`, with their OFL licence.
- Share picture: edit `scripts/og.html`, then `PLAYWRIGHT_FROM=../alephgrid/web/package.json npm run og`.
  Pages with a headline of their own: edit `src/data/cards.mjs`, then `node scripts/make-page-og.mjs`.
  Playwright comes from a checkout of the product repository beside this one.
- Icons: `npm run icons`, from `public/favicon.svg`.

## The function reference

`npm run functions` writes `src/content/docs/docs/reference/functions/` and the names on the home page from
`src/data/function-catalog.json`. After a release, copy the new catalog over that file, run it, and commit the result.
Do not edit those pages: the words that the script changes or adds are in two lists at its top.

## Pictures in the docs

Scripts in `scripts/docs-captures/` make them: each starts the released program on a throwaway folder,
goes through the steps of one page with made-up data, and writes the files to `src/assets/docs/<page>/`.
`src/assets/docs/manifest.json` records the version, the date and the script of each file. The sample file that
a page links, `public/samples/orders.csv`, comes from the same script, so it is the file in the pictures.
To make them again:

```bash
ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/getting-started.mjs
```

Most scripts use `session.mjs`, which runs the steps of a page four times: light and dark, wide and phone.
`ONLY=` with the name of a pass runs one of them and does not write the manifest. The scripts of the pages under
`/docs/tools/` use `tools.mjs`. `CAPTURE_TO=` with a folder writes PNG files there and leaves the site alone.

For a build that does not carry its screens, name their folder in `ALEPHGRID_WEB_DIR`. For a build made
before its version number was raised, `ALEPHGRID_CAPTURE_AS` is what the manifest records, such as
`0.6.0 (unreleased, 25 Dec 2026)`.

This needs `ffmpeg`, and Playwright from a checkout of the product repository (`PLAYWRIGHT_FROM`, as for
the share picture). Every picture is made again in each run. Look at each one before you commit it.

## For AI assistants and search crawlers

- Every page has a Markdown twin: `/docs/teams/` has `/docs/teams.md`, and the home page has
  `/index.md`. `src/pages/[...entry].md.ts` makes those of the docs and the blog, and
  `src/integrations/markdown-twins.mjs` those of the marketing pages, from the built HTML. Both use
  `src/lib/markdown.ts`. The marketing twins exist only after a build, not in `npm run dev`. After changing the markup of a marketing page, read its twin in `dist/`.
- `llms.txt` lists every twin. Its text comes from `src/lib/llms.mjs`; the version is read from
  `releases.json`. `starlight-llms-txt` writes the file, and `llms-full.txt` and `llms-small.txt`.
- `markdown-twins.mjs` also writes `dist/_headers`, so Cloudflare serves the twins as
  Markdown and names the HTML page as canonical. Cloudflare reads at most 100 rules, so the function
  reference has one rule for its whole folder.
- `/mcp` is a public, read-only MCP server that searches and reads the site's text. `src/worker/` is its
  code, and the only code that runs on Cloudflare: every other address is a static file.
  `src/integrations/docs-index.mjs` writes what it searches, `dist/docs-index/`, from the twins; page text
  comes from the twins themselves.
  `/docs/docs-mcp/` explains it to readers, and `public/.well-known/mcp/docs-server.json` describes it in
  the registry's format. `server.json` beside it describes the product's own MCP server, which is another thing.
- After a change to the server, `wrangler.jsonc` or the twins, run its test. It starts the built site twice
  on this computer, with and without the server, sends what a client sends, and checks that every other
  address answers the same in both. It also measures the computing time of a first search and fails above 8 ms,
  because Cloudflare's free plan stops a request at 10 ms. It needs no account; `npx` fetches Wrangler the first time.

  ```bash
  npm run build && npm run test:mcp
  npx wrangler deploy --dry-run
  ```
- `src/lib/json-ld.ts` holds the structured data of the home page. Facts only. `starlight-blog` writes
  that of the posts.

## What comes from the product repository

These are copies. When the product changes, change them here too.

| Here | Source in `alephgrid/alephgrid` |
| --- | --- |
| `src/content/docs/docs/**` | Written for the site. The long guides it links to are in `docs/` there |
| `src/data/function-catalog.json` | `crates/alephgrid-core/data/function_catalog.json` |
| `src/data/functions.json`, `src/content/docs/docs/reference/functions/` | Written by `npm run functions` from the copy above |
| `src/data/releases.json` | Written by `scripts/release-data.mjs`. Each release's version, files, sizes and SHA-256 sums |
| `public/.well-known/mcp/server.json` | The entry in the MCP registry |
| `src/assets/alephgrid-*.svg`, `public/favicon.svg` | `assets/brand/` |
| `src/assets/home/`, `src/assets/docs/` | Pictures of the running app |

## Licence

Apache-2.0, see `LICENSE`. The Geist fonts are under the SIL Open Font License, see `src/fonts/OFL-Geist.txt`.
