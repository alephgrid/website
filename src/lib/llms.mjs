// The parts of llms.txt that starlight-llms-txt takes as options. Read once, when the config loads.
import { readdirSync, readFileSync } from 'node:fs';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import releases from '../data/releases.json' with { type: 'json' };
import { pages } from '../data/pages.mjs';
import { sidebar } from '../data/sidebar.mjs';
import { root as functionsRoot } from './function-catalog.mjs';
import { markdownPath } from './markdown-path.mjs';

const v = releases.current.version;
const content = new URL('../content/docs/', import.meta.url);

/** Every entry of the docs collection by id, with its front matter. */
const entries = new Map(
  readdirSync(content, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => /** @type {const} */ ([
      file.replace(/(\/index)?\.mdx?$/, ''),
      parseFrontmatter(readFileSync(new URL(file, content), 'utf8')).frontmatter,
    ]))
    .filter(([, data]) => !data.draft),
);

export const llmsDescription = `An open-source, self-hosted spreadsheet for data that does not fit in a spreadsheet: big tables stored in DuckDB and streamed to the grid a screen at a time (measured on a 20-million-row table), Excel-compatible formulas, optional SQL, teams, and agents that read and edit over MCP. Small agent changes that can be undone may apply at once; everything else waits for a person. Version ${v}; install with npx, uvx or Docker, download a binary, or build from source.`;

/** @param {{ site: string, base: string }} options */
export function llmsDetails({ site, base }) {
  const home = base.replace(/\/?$/, '/');
  const line = (/** @type {string} */ path, /** @type {string} */ title, /** @type {string} */ description) =>
    `- [${title}](${new URL(markdownPath(home + path.slice(1), home), site)}): ${description}`;

  const listed = new Set();
  const entry = (/** @type {{ slug: string }} */ { slug }) => {
    const data = entries.get(slug);
    if (!data) throw new Error(`llms.txt: the sidebar names ${slug}, which does not exist`);
    listed.add(slug);
    return line(`/${slug}/`, data.title, data.description);
  };
  // The function reference is a section of its own: its index and the page of each category. The page of a
  // category links its functions, and one line here gives the pattern of their addresses.
  const docs = sidebar.flatMap(({ label, items }) => {
    const groups = items.filter((item) => 'items' in item);
    return [
      `## ${label}\n\n${items.filter((item) => 'slug' in item).map(entry).join('\n')}`,
      ...groups.map((group) => {
        const lines = group.items.map((item) => ('items' in item ? item.items.map(entry)[0] : entry(item)));
        const address = new URL(markdownPath(`${home}${functionsRoot}/xlookup/`, home), site);
        return `## ${group.label}\n\nEach reviewed function has a page too, such as ${address}. The page of its category links it.\n\n${lines.join('\n')}`;
      }),
    ];
  });

  const posts = [...entries]
    .filter(([id]) => id.startsWith('blog/'))
    .sort(([, a], [, b]) => Number(new Date(b.date)) - Number(new Date(a.date)))
    .map(([id, data]) => {
      listed.add(id);
      return line(`/${id}/`, data.title, data.excerpt);
    });

  const missing = [...entries.keys()].filter((id) => !listed.has(id));
  if (missing.length) throw new Error(`llms.txt: not in src/data/sidebar.mjs: ${missing.join(', ')}`);

  return [
    `The documentation below describes shipped behavior of the current release, ${v}. Canonical site: https://alephgrid.dev — source: https://github.com/alephgrid/alephgrid`,
    'Every page has a Markdown version, linked below. Its address is the page address without the last slash, plus `.md`.',
    `An MCP server at ${new URL('/mcp', site)} searches and reads these pages, with no account or key. It cannot reach any workbook. [How to connect](${new URL(markdownPath(`${home}docs/docs-mcp/`, home), site)}).`,
    `## Alephgrid\n\n${Object.values(pages).map((p) => line(p.path, p.title, p.description)).join('\n')}`,
    ...docs,
    `## Blog\n\n${[line('/blog/', 'Blog', 'All posts, newest first.'), ...posts].join('\n')}`,
  ].join('\n\n');
}
