// Runs after the build, on the files in dist. Writes docs-index.json: the text of every docs page, blog post
// and marketing page, for the documentation MCP server (src/worker/). The text is that of the Markdown twins,
// so markdown-twins.mjs must run first.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import GithubSlugger from 'github-slugger'; // comes with Astro, which makes the ids of the docs headings with it
import { pages } from '../data/pages.mjs';
import releases from '../data/releases.json' with { type: 'json' };
import { sidebar } from '../data/sidebar.mjs';
import { markdownPath } from '../lib/markdown-path.mjs';

/** The words of a heading, without Markdown signs. */
const plain = (/** @type {string} */ text) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    .replace(/\\(.)/g, '$1')
    .trim();

/**
 * Every heading below the title: [level, id, words, position in the text, whether the page has that id].
 * @param {string} text
 * @param {string} html
 */
function headings(text, html) {
  const slugger = new GithubSlugger();
  /** @type {[number, string, string, number, boolean][]} */
  const found = [];
  let fence = '';
  let position = 0;
  for (const line of text.split('\n')) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && !fence) fence = mark;
    else if (mark && mark.startsWith(fence)) fence = '';
    const heading = fence ? null : /^(#{2,6}) (.+)$/.exec(line);
    if (heading) {
      const words = plain(heading[2]);
      const id = slugger.slug(words);
      found.push([heading[1].length, id, words, position, html.includes(`id="${id}"`)]);
    }
    position += line.length + 1;
  }
  return found;
}

/**
 * @param {{ site: string }} options
 * @returns {import('astro').AstroIntegration}
 */
export default function docsIndex({ site }) {
  return {
    name: 'docs-index',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const page = async (/** @type {string} */ group, /** @type {string} */ path, /** @type {{ title: string, description: string } | undefined} */ about) => {
          const text = (await readFile(new URL(`.${markdownPath(path)}`, dir), 'utf8')).trim();
          const html = await readFile(new URL(`.${path}index.html`, dir), 'utf8');
          // The twins of the docs and the blog start with the title and the description.
          const [, title, description] = /^# (.+)\n\n> (.+)/.exec(text) ?? [];
          if (!about && !title) throw new Error(`docs-index: ${path} does not start with a title and a description`);
          return {
            path,
            title: about?.title ?? plain(title),
            description: about?.description ?? plain(description),
            group,
            headings: headings(text, html),
            text,
          };
        };

        const posts = (await readdir(new URL('blog/', dir))).filter((file) => file.endsWith('.md')).sort();
        // A group inside a group, such as the function reference, is a group of its own here, named once.
        /** @type {{ group: string, slug: string }[]} */
        const listed = [];
        /** @type {string[]} */
        const groups = [];
        const walk = (/** @type {any[]} */ items, /** @type {string} */ group, /** @type {boolean} */ nested) => {
          if (!groups.includes(group)) groups.push(group);
          for (const item of items) {
            if (item.slug) listed.push({ group, slug: item.slug });
            else if (item.items) walk(item.items, nested ? group : item.label, true);
          }
        };
        for (const { label, items } of sidebar) walk(items, label, false);
        const index = {
          site: new URL(site).origin,
          version: releases.current.version,
          groups: [...groups, 'Blog', 'Website'],
          pages: await Promise.all([
            ...listed.map(({ group, slug }) => page(group, `/${slug}/`)),
            ...posts.map((file) => page('Blog', `/blog/${file.slice(0, -3)}/`)),
            ...Object.values(pages).map((about) => page('Website', about.path, about)),
          ]),
        };
        const json = JSON.stringify(index);
        await writeFile(new URL('docs-index.json', dir), json);
        logger.info(`docs-index.json: ${index.pages.length} pages, ${Math.round(Buffer.byteLength(json) / 1024)} KB`);
      },
    },
  };
}
