// Runs after the build, on the files in dist.
// 1. Writes the Markdown twins of the marketing pages from their finished HTML, so the text cannot drift
//    from what people read. An endpoint that imports these pages would add their styles to the docs.
// 2. Writes _headers, which Cloudflare reads for Workers static assets. Each twin is served as UTF-8
//    Markdown and names its HTML page as the canonical one, so the two do not count as duplicates.
//    https://developers.cloudflare.com/workers/static-assets/headers/
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { pages } from '../data/pages.mjs';
import { markdownPath } from '../lib/markdown-path.mjs';
import { root as functionsRoot } from '../lib/function-catalog.mjs';
import { htmlToMarkdown } from '../lib/markdown.ts';

const MAX_RULES = 100; // Cloudflare's limit for one file
// Folders with too many twins for a rule each. One rule with a splat covers all pages below the folder. It also
// matches an address that does not exist, so the other pages keep their own rules.
const FOLDERS = [`${functionsRoot}/`];

/**
 * @param {{ site: string, base: string }} options
 * @returns {import('astro').AstroIntegration}
 */
export default function markdownTwins({ site, base }) {
  const home = base.replace(/\/?$/, '/');
  return {
    name: 'markdown-twins',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        for (const { path } of Object.values(pages)) {
          const html = await readFile(new URL(`.${path}index.html`, dir), 'utf8');
          const markdown = await htmlToMarkdown(html, new URL(home + path.slice(1), site).href);
          await writeFile(new URL(`.${markdownPath(path)}`, dir), `${markdown}\n`);
        }

        const files = (await readdir(dir, { recursive: true })).filter((file) => file.endsWith('.md')).sort();
        const rule = (/** @type {string} */ file, page = `${file.slice(0, -3)}/`) => [
          `${home}${file}`,
          '  Content-Type: text/markdown; charset=utf-8',
          `  Link: <${new URL(home + page, site)}>; rel="canonical"`,
        ].join('\n');
        const rules = [
          ...files.filter((file) => !FOLDERS.some((folder) => file.startsWith(folder))).map((file) => rule(file, file === 'index.md' ? '' : undefined)),
          ...FOLDERS.map((folder) => rule(`${folder}*.md`, `${folder}:splat/`)),
        ];
        if (rules.length > MAX_RULES) throw new Error(`_headers: ${rules.length} rules, but Cloudflare reads only ${MAX_RULES}`);
        await writeFile(new URL('_headers', dir), `${rules.join('\n\n')}\n`);
        logger.info(`${files.length} Markdown twins, and _headers with ${rules.length} rules for them`);
      },
    },
  };
}
