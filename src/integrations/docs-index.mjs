// Runs after the build, on the files in dist. Writes what the documentation MCP server (src/worker/) searches,
// for every docs page, blog post and marketing page. The words are those of the Markdown twins, so
// markdown-twins.mjs must run first. The page text is not repeated: the server reads the twins.
//
// Cloudflare gives a request little computing time, so the work is done here. The .txt files have one entry on
// each line, and the server reads only the files, and parses only the lines, that it needs:
//   docs-index/about.json  the site, the version and the groups of pages
//   docs-index/pages.txt   a page: [path, title, description, group, headings]
//   docs-index/a.txt       the words that start with a; 0.txt has those with a digit and _.txt the rest.
//                          A word, a tab, and where it stands: for each page its number (its line in pages.txt),
//                          1 if in the title plus 2 if in the description, how many sections follow, and for each
//                          section twice its number, plus 1 if in the heading, and how often it stands in the text
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import GithubSlugger from 'github-slugger'; // comes with Astro, which makes the ids of the docs headings with it
import { pages } from '../data/pages.mjs';
import releases from '../data/releases.json' with { type: 'json' };
import { sidebar } from '../data/sidebar.mjs';
import { markdownPath } from '../lib/markdown-path.mjs';
import { wordFile } from '../lib/word-file.mjs';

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

const wordsOf = (/** @type {string} */ text) => text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];

/**
 * The files of words, by name.
 * @param {{ title: string, description: string, headings: ReturnType<typeof headings>, text: string }[]} all
 */
function words(all) {
  /** @type {Map<string, Map<number, { about: number, sections: Map<number, { head: number, count: number }> }>>} */
  const found = new Map();
  all.forEach(({ title, description, headings, text }, number) => {
    const at = (/** @type {string} */ word) => {
      if (!found.has(word)) found.set(word, new Map());
      const pages = /** @type {NonNullable<ReturnType<typeof found.get>>} */ (found.get(word));
      if (!pages.has(number)) pages.set(number, { about: 0, sections: new Map() });
      return /** @type {NonNullable<ReturnType<typeof pages.get>>} */ (pages.get(number));
    };
    for (const word of wordsOf(title)) at(word).about |= 1;
    for (const word of wordsOf(description)) at(word).about |= 2;
    // Section 0 is what stands before the first heading.
    const starts = [0, ...headings.map(([, , , start]) => start)];
    starts.forEach((start, i) => {
      const section = (/** @type {string} */ word) => {
        const { sections } = at(word);
        if (!sections.has(i)) sections.set(i, { head: 0, count: 0 });
        return /** @type {{ head: number, count: number }} */ (sections.get(i));
      };
      for (const word of wordsOf(text.slice(start, starts[i + 1]))) section(word).count += 1;
      if (i > 0) for (const word of wordsOf(headings[i - 1][2])) section(word).head = 1;
    });
  });
  /** @type {Record<string, string>} */
  const files = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz0_'].map((sign) => [wordFile(sign), '']));
  for (const [word, pages] of [...found].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const places = [...pages].flatMap(([number, { about, sections }]) => [
      number, about, sections.size, ...[...sections].flatMap(([i, { head, count }]) => [i * 2 + head, count]),
    ]);
    files[wordFile(word)] += `${word}\t${places}\n`;
  }
  return files;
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
        const about = { site: new URL(site).origin, version: releases.current.version, groups: [...groups, 'Blog', 'Website'] };
        const all = await Promise.all([
          ...listed.map(({ group, slug }) => page(group, `/${slug}/`)),
          ...posts.map((file) => page('Blog', `/blog/${file.slice(0, -3)}/`)),
          ...Object.values(pages).map((known) => page('Website', known.path, known)),
        ]);
        const files = {
          'about.json': JSON.stringify(about),
          'pages.txt': all.map(({ path, title, description, group, headings }) => JSON.stringify([path, title, description, group, headings])).join('\n'),
          ...words(all),
        };
        await mkdir(new URL('docs-index/', dir), { recursive: true });
        for (const [name, text] of Object.entries(files)) await writeFile(new URL(`docs-index/${name}`, dir), text);
        const size = Object.values(files).reduce((sum, text) => sum + Buffer.byteLength(text), 0);
        logger.info(`docs-index: ${all.length} pages, ${Object.keys(files).length} files, ${Math.round(size / 1024)} KB`);
      },
    },
  };
}
