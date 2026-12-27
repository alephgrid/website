// The documentation the server answers from, and its three tools. Everything comes from docs-index.json, which
// src/integrations/docs-index.mjs writes at build time. No tool fetches an address that a caller sent.

/** [level, id, words, position in the text, whether the page has that id] */
type Heading = [level: number, id: string, words: string, start: number, linked: boolean];
type Page = { path: string; title: string; description: string; group: string; headings: Heading[]; text: string };
export type Index = { site: string; version: string; groups: string[]; pages: Page[] };

type Result = { content: { type: 'text'; text: string }[]; isError: boolean };
type Args = Record<string, unknown>;

const MAX_QUERY = 200;
const MAX_TERMS = 12;
const MAX_RESULTS = 20;
const MAX_PATH = 300;
/** Characters of a page in one answer. */
const PART = 15_000;
const EXCERPT = 280;

const answer = (text: string): Result => ({ content: [{ type: 'text', text }], isError: false });
/** A mistake that the caller can correct. The text never repeats what was sent. */
const mistake = (text: string): Result => ({ content: [{ type: 'text', text }], isError: true });

export const tools = (index: Index) => {
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  return [
    {
      name: 'search_docs',
      title: 'Search the Alephgrid documentation',
      description:
        'Full-text search over the documentation, blog and web pages of Alephgrid. Returns the best pages first, each with its path, the section that matches best, a short excerpt and the address. Use a few key words, such as "postgres import" or "undo limit". Then call read_page with the path.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', minLength: 1, maxLength: MAX_QUERY, description: 'Words to look for.' },
          limit: { type: 'integer', minimum: 1, maximum: MAX_RESULTS, default: 5, description: 'How many pages to return.' },
        },
        required: ['query'],
        additionalProperties: false,
      },
      annotations,
    },
    {
      name: 'read_page',
      title: 'Read a page of the Alephgrid documentation',
      description: `Returns one page as Markdown, at most ${PART} characters at a time. For a longer page the answer says which offset to ask for next. Give a section to read only that part of the page.`,
      inputSchema: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            minLength: 1,
            maxLength: MAX_PATH,
            description: `A path from search_docs or list_pages, such as /docs/teams/, or the full address of a page on ${index.site}.`,
          },
          section: { type: 'string', minLength: 1, maxLength: MAX_PATH, description: 'A heading of the page, or its id, such as history-and-undo.' },
          offset: { type: 'integer', minimum: 0, default: 0, description: 'The character to start from, within the page or the section.' },
        },
        required: ['path'],
        additionalProperties: false,
      },
      annotations,
    },
    {
      name: 'list_pages',
      title: 'List the pages of the Alephgrid documentation',
      description: 'Lists every page with its path, title and description, in the groups of the documentation sidebar.',
      inputSchema: {
        type: 'object',
        properties: { section: { type: 'string', enum: index.groups, description: 'Only this group.' } },
        additionalProperties: false,
      },
      annotations,
    },
  ];
};

/** Runs a tool. Undefined when there is no tool of that name. */
export function callTool(index: Index, name: string, args: Args): Result | undefined {
  const tool = tools(index).find((known) => known.name === name);
  if (!tool) return undefined;
  const known = Object.keys(tool.inputSchema.properties);
  if (Object.keys(args).some((key) => !known.includes(key))) return mistake(`Unknown argument. ${name} takes: ${known.join(', ')}.`);
  if (name === 'search_docs') return searchDocs(index, args);
  if (name === 'read_page') return readPage(index, args);
  return listPages(index, args);
}

const isText = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim() !== '' && value.length <= max;
const isCount = (value: unknown, min: number, max: number): value is number => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

// Search

const common = new Set('a an and are as at be by can do does for from how i in is it my of on or that the this to what when where which with'.split(' '));
/** Whether a letter, a digit or _ stands at a place in a text. By code, as this runs for every match: a pattern is much slower. */
const isWord = (text: string, at: number) => {
  const code = text.charCodeAt(at); // not a number past either end
  return (code >= 97 && code <= 122) || (code >= 48 && code <= 57) || code === 95 || (code >= 0xc0 && code < 0x2000);
};

/** The words to look for, with simple endings cut, so that "imports" finds "import" and "importing". */
function terms(query: string): string[] {
  const words = query.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];
  const telling = words.filter((word) => !common.has(word));
  const cut = (telling.length ? telling : words).map((word) => {
    if (word.length > 6) return word.replace(/(?:ing|ed|es|s)$/, '');
    return word.length > 3 ? word.replace(/([^s])s$/, '$1') : word;
  });
  return [...new Set(cut)].slice(0, MAX_TERMS);
}

/** How often a word stands in a text. Words that only start with it count half. */
function count(text: string, term: string): number {
  let total = 0;
  for (let at = text.indexOf(term); at >= 0; at = text.indexOf(term, at + term.length)) {
    if (isWord(text, at - 1)) continue;
    if (!isWord(text, at + term.length)) total += 1;
    else if (term.length > 2) total += 0.5;
  }
  return total;
}

type Section = { heading?: Heading; words: string; start: number; text: string };
type Prepared = { page: Page; title: string; description: string; sections: Section[] };
const prepared = new WeakMap<Index, Prepared[]>();

/** Every page cut at its headings, in lower case. Made once for each index. */
function prepare(index: Index): Prepared[] {
  let pages = prepared.get(index);
  if (!pages) {
    pages = index.pages.map((page) => {
      const starts: (Heading | undefined)[] = [undefined, ...page.headings];
      return {
        page,
        title: page.title.toLowerCase(),
        description: page.description.toLowerCase(),
        sections: starts.map((heading, i) => {
          const start = heading?.[3] ?? 0;
          return { heading, words: heading?.[2].toLowerCase() ?? '', start, text: page.text.slice(start, starts[i + 1]?.[3]).toLowerCase() };
        }),
      };
    });
    prepared.set(index, pages);
  }
  return pages;
}

function searchDocs(index: Index, { query, limit = 5 }: Args): Result {
  if (!isText(query, MAX_QUERY)) return mistake(`query must be text of 1 to ${MAX_QUERY} characters.`);
  if (!isCount(limit, 1, MAX_RESULTS)) return mistake(`limit must be a whole number from 1 to ${MAX_RESULTS}.`);
  const wanted = terms(query);
  if (!wanted.length) return mistake('query must contain at least one letter or number.');

  const pages = prepare(index);
  // A word that few pages use says more than one that all of them use.
  const weights = wanted.map((term) => {
    const used = pages.filter(({ title, sections }) => count(title, term) || sections.some(({ text }) => count(text, term))).length;
    return Math.log(1 + pages.length / (1 + used));
  });

  const hits = pages.flatMap(({ page, title, description, sections }) => {
    const about = wanted.map((term) => 10 * Math.min(1, count(title, term)) + 3 * Math.min(1, count(description, term)));
    let best: { score: number; section: Section } | undefined;
    for (const section of sections) {
      let score = 0;
      let found = 0;
      wanted.forEach((term, i) => {
        const here = 8 * Math.min(1, count(section.words, term)) + 2 * Math.log2(1 + count(section.text, term));
        if (here || about[i]) found += 1;
        score += weights[i]! * (here + about[i]!);
      });
      // Sections with all the words come before those that repeat one of them.
      score *= (found / wanted.length) ** 2;
      if (score > 0 && (!best || score > best.score)) best = { score, section };
    }
    return best ? [{ page, ...best }] : [];
  });
  hits.sort((a, b) => b.score - a.score || (a.page.path < b.page.path ? -1 : 1));

  if (!hits.length) return answer('Nothing found. Try other or fewer words, or call list_pages to see every page.');
  const list = hits.slice(0, limit).map(({ page, section }, i) => {
    const { heading } = section;
    return [
      `${i + 1}. ${page.title}`,
      `   path: ${page.path}`,
      ...(heading ? [`   section: ${heading[2]} (${heading[1]})`] : []),
      `   url: ${address(index, page, heading)}`,
      `   excerpt: ${excerpt(page, section, wanted)}`,
    ].join('\n');
  });
  return answer(list.join('\n\n'));
}

const address = (index: Index, page: Page, heading?: Heading) => `${index.site}${page.path}${heading?.[4] ? `#${heading[1]}` : ''}`;

/** The words around the first match in a section, on one line. */
function excerpt(page: Page, section: Section, wanted: string[]): string {
  const bodyStart = section.heading ? Math.max(0, section.text.indexOf('\n')) : 0;
  const body = section.text.slice(bodyStart);
  const first = Math.min(...wanted.map((term) => body.indexOf(term)).filter((at) => at >= 0), body.length);
  const from = first === body.length ? 0 : Math.max(0, first - 80);
  const start = section.start + bodyStart + from;
  const end = Math.min(start + EXCERPT, section.start + section.text.length);
  let text = page.text.slice(start, end);
  if (from > 0) text = text.replace(/^\S*\s/, '… ');
  if (end < section.start + section.text.length) text = text.replace(/\s\S*$/, ' …');
  return text.replace(/\s+/g, ' ').trim();
}

// Reading

/** The page a path or an address of this site names. Only compared with the known pages, never fetched. */
function findPage(index: Index, given: string): { page: Page; id: string } | undefined {
  let url: URL;
  try {
    url = new URL(given.trim(), `${index.site}/`);
  } catch {
    return undefined;
  }
  const own = new URL(index.site).hostname;
  if (!/^https?:$/.test(url.protocol) || (url.hostname !== own && url.hostname !== `www.${own}`)) return undefined;
  const path = `${url.pathname.replace(/(?:\/index)?(?:\.md|\.html)$/, '').replace(/\/+$/, '')}/`;
  const page = index.pages.find((known) => known.path === path);
  return page && { page, id: url.hash.slice(1) };
}

function readPage(index: Index, { path, section, offset = 0 }: Args): Result {
  if (!isText(path, MAX_PATH)) return mistake(`path must be text of 1 to ${MAX_PATH} characters, such as /docs/teams/.`);
  if (section !== undefined && !isText(section, MAX_PATH)) return mistake(`section must be text of 1 to ${MAX_PATH} characters.`);
  if (!isCount(offset, 0, Number.MAX_SAFE_INTEGER)) return mistake('offset must be a whole number, 0 or more.');
  const found = findPage(index, path);
  if (!found) return mistake(`There is no such page on ${index.site}. Call list_pages for every path, or search_docs to find one.`);

  const { page } = found;
  const wanted = (section ?? found.id).trim().replace(/^#+\s*/, '').toLowerCase();
  const at = wanted ? page.headings.findIndex(([, id, words]) => id === wanted || words.toLowerCase() === wanted) : -1;
  if (section !== undefined && at < 0) {
    const names = page.headings.map(([, id, words]) => `- ${words} (${id})`);
    return mistake(names.length ? `This page has no such section. Its sections:\n${names.join('\n')}` : 'This page has no sections. Leave section out.');
  }

  const heading = page.headings[at];
  const next = heading && page.headings.slice(at + 1).find(([level]) => level <= heading[0]);
  const text = heading ? page.text.slice(heading[3], next?.[3]).trim() : page.text;
  if (offset > 0 && offset >= text.length) return mistake(`offset is past the end: there are ${text.length} characters.`);

  let end = Math.min(offset + PART, text.length);
  if (end < text.length) {
    const line = text.lastIndexOf('\n', end);
    if (line > offset + PART / 2) end = line + 1;
  }
  const about = [
    `Title: ${page.title}`,
    `URL: ${address(index, page, heading)}`,
    ...(offset > 0 || end < text.length ? [`Characters: ${offset} to ${end} of ${text.length}`] : []),
    ...(end < text.length ? [`More: call read_page again with the same path${heading ? ' and section' : ''} and offset ${end}`] : []),
  ];
  return answer(`${about.join('\n')}\n\n---\n\n${text.slice(offset, end)}`);
}

function listPages(index: Index, { section }: Args): Result {
  if (section !== undefined && !index.groups.includes(section as string)) return mistake(`section must be one of: ${index.groups.join(', ')}.`);
  const groups = section === undefined ? index.groups : [section as string];
  const lists = groups.map((group) => {
    const pages = index.pages.filter((page) => page.group === group);
    return `## ${group}\n\n${pages.map(({ path, title, description }) => `- ${path}: ${title}. ${description}`).join('\n')}`;
  });
  return answer(lists.join('\n\n'));
}
