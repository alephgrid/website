import { wordFile } from '../lib/word-file.mjs';

// The documentation the server answers from, and its three tools. Everything comes from files of this site: those
// in docs-index/, which src/integrations/docs-index.mjs writes at build time and describes, and the Markdown twins.
// No tool fetches an address that a caller sent.
//
// A request may use little computing time (10 ms on Cloudflare's free plan), so the long files stay text and
// only the lines that a request needs are parsed.

/** [level, id, words, position in the text, whether the page has that id] */
type Heading = [level: number, id: string, words: string, start: number, linked: boolean];
type Page = [path: string, title: string, description: string, group: string, headings: Heading[]];
export type About = { site: string; version: string; groups: string[] };
/** Reads a text file of this site, by its path. */
export type Read = (path: string) => Promise<string>;

type Result = { content: { type: 'text'; text: string }[]; isError: boolean };
type Args = Record<string, unknown>;

const MAX_QUERY = 200;
const MAX_TERMS = 12;
/** How many of them count. The rarest do: the others say least and take the most time. */
const SCORED_TERMS = 6;
const MAX_RESULTS = 20;
const MAX_PATH = 300;
/** Characters of a page in one answer. */
const PART = 15_000;
const EXCERPT = 280;

export const FOLDER = '/docs-index/';
export const ABOUT = `${FOLDER}about.json`;
const PAGES = `${FOLDER}pages.txt`;

const answer = (text: string): Result => ({ content: [{ type: 'text', text }], isError: false });
/** A mistake that the caller can correct. The text never repeats what was sent. */
const mistake = (text: string): Result => ({ content: [{ type: 'text', text }], isError: true });

export const tools = (about: About) => {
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
            description: `A path from search_docs or list_pages, such as /docs/teams/, or the full address of a page on ${about.site}.`,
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
        properties: { section: { type: 'string', enum: about.groups, description: 'Only this group.' } },
        additionalProperties: false,
      },
      annotations,
    },
  ];
};

/** Runs a tool. Undefined when there is no tool of that name. */
export async function callTool(about: About, read: Read, name: string, args: Args): Promise<Result | undefined> {
  const tool = tools(about).find((known) => known.name === name);
  if (!tool) return undefined;
  const known = Object.keys(tool.inputSchema.properties);
  if (Object.keys(args).some((key) => !known.includes(key))) return mistake(`Unknown argument. ${name} takes: ${known.join(', ')}.`);
  if (name === 'search_docs') return searchDocs(about, read, args);
  if (name === 'read_page') return readPage(about, read, args);
  return listPages(about, read, args);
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

type Term = { word: string; stem: string };

/** The words to look for, and each without a simple ending, so that "imports" finds "import" and "importing". */
function terms(query: string): Term[] {
  const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [])];
  const telling = words.filter((word) => !common.has(word));
  return (telling.length ? telling : words).slice(0, MAX_TERMS).map((word) => {
    if (word.length > 6) return { word, stem: word.replace(/(?:ing|ed|es|s)$/, '') };
    return { word, stem: word.length > 3 ? word.replace(/([^s])s$/, '$1') : word };
  });
}

/** What one page has of the words: points for the title and description, and for each section, by word. */
type Found = { about: number[]; sections: Map<number, { head: number; count: number }[]> };

/** The places of a word, as text, from its file. Other words with its stem count half. The lines are sorted. */
function places(words: string, { word, stem }: Term): { share: number; text: string }[] {
  const start = stem.length > 2 ? stem : `${word}\t`;
  const lines = [];
  let at = words.startsWith(start) ? 0 : words.indexOf(`\n${start}`) + 1;
  while (words.startsWith(start, at)) {
    const tab = words.indexOf('\t', at);
    const end = words.indexOf('\n', tab);
    lines.push({ share: words.slice(at, tab) === word ? 1 : 0.5, text: words.slice(tab + 1, end) });
    at = end + 1;
  }
  return lines;
}

/** Adds the places of the word with number i to `found`, and returns how many pages have it. */
function add(lines: ReturnType<typeof places>, i: number, found: Map<number, Found>): number {
  const pages = new Set<number>();
  for (const { share, text } of lines) {
    const numbers = JSON.parse(`[${text}]`) as number[];
    for (let at = 0; at < numbers.length; ) {
      const page = numbers[at]!;
      const flags = numbers[at + 1]!;
      const end = at + 3 + 2 * numbers[at + 2]!;
      pages.add(page);
      let here = found.get(page);
      if (!here) found.set(page, (here = { about: [], sections: new Map() }));
      here.about[i] = Math.max(here.about[i] ?? 0, share * ((flags & 1 ? 10 : 0) + (flags & 2 ? 3 : 0)));
      for (at += 3; at < end; at += 2) {
        const number = numbers[at]! >> 1;
        let section = here.sections.get(number);
        if (!section) here.sections.set(number, (section = []));
        const sum = (section[i] ??= { head: 0, count: 0 });
        if (numbers[at]! & 1) sum.head = Math.max(sum.head, share);
        sum.count += share * numbers[at + 1]!;
      }
    }
  }
  return pages.size;
}

/** The line of the page whose address ends in the words of the query: /docs/reference/functions/date/ for "DATE function". */
function namedPage(query: string, lines: string[]): number {
  const words = query.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];
  const name = (some: string[]) => (some.length ? lines.findIndex((line) => line.startsWith(`/${some.join('-')}/",`, line.indexOf('/",') - some.join('-').length - 1)) : -1);
  const whole = name(words);
  return whole >= 0 ? whole : name(words.filter((word) => !['excel', 'formula', 'function'].includes(word)));
}

async function searchDocs(about: About, read: Read, { query, limit = 5 }: Args): Promise<Result> {
  if (!isText(query, MAX_QUERY)) return mistake(`query must be text of 1 to ${MAX_QUERY} characters.`);
  if (!isCount(limit, 1, MAX_RESULTS)) return mistake(`limit must be a whole number from 1 to ${MAX_RESULTS}.`);
  const wanted = terms(query);
  if (!wanted.length) return mistake('query must contain at least one letter or number.');

  const [list, ...files] = await Promise.all([read(PAGES), ...wanted.map(({ word }) => read(FOLDER + wordFile(word)))]);
  const lines = list.split('\n');
  const size = (found: ReturnType<typeof places>) => found.reduce((sum, { text }) => sum + text.length, 0);
  // A word that no page has counts too: it lowers every page alike.
  const scored = wanted.map((term, i) => places(files[i]!, term)).sort((a, b) => size(a) - size(b)).slice(0, SCORED_TERMS);
  const found = new Map<number, Found>();
  // A word that few pages use says more than one that all of them use.
  const weights = scored.map((places, i) => Math.log(1 + lines.length / (1 + add(places, i, found))));

  const named = namedPage(query, lines);

  const hits = [...found].map(([number, { about: points, sections }]) => {
    let best = { score: 0, section: 0 };
    for (const section of new Set([0, ...sections.keys()])) {
      const has = sections.get(section);
      let score = 0;
      let matched = 0;
      weights.forEach((weight, i) => {
        const here = 8 * (has?.[i]?.head ?? 0) + 2 * Math.log2(1 + (has?.[i]?.count ?? 0)) + (points[i] ?? 0);
        if (here) matched += 1;
        score += weight * here;
      });
      // Sections with all the words come before those that repeat one of them.
      score *= (matched / scored.length) ** 2;
      if (score > best.score) best = { score, section };
    }
    return { number, section: best.section, score: number === named ? Infinity : best.score };
  });
  hits.sort((a, b) => (a.score === b.score ? a.number - b.number : b.score - a.score));
  if (!hits.length) return answer('Nothing found. Try other or fewer words, or call list_pages to see every page.');

  const results = hits.slice(0, limit).map(async ({ number, section }, i) => {
    const page = JSON.parse(lines[number]!) as Page;
    const [path, title, , , headings] = page;
    const heading = headings[section - 1];
    const text = (await readTwin(read, page)).slice(heading?.[3] ?? 0, headings[section]?.[3]);
    return [
      `${i + 1}. ${title}`,
      `   path: ${path}`,
      ...(heading ? [`   section: ${heading[2]} (${heading[1]})`] : []),
      `   url: ${address(about, page, heading)}`,
      `   excerpt: ${excerpt(heading ? text.slice(text.indexOf('\n') + 1) : text, wanted)}`,
    ].join('\n');
  });
  return answer((await Promise.all(results)).join('\n\n'));
}

const address = (about: About, [path]: Page, heading?: Heading) => `${about.site}${path}${heading?.[4] ? `#${heading[1]}` : ''}`;

/** The words around the first match in a section, on one line. */
function excerpt(section: string, wanted: Term[]): string {
  const lower = section.toLowerCase();
  const first = Math.min(...wanted.map(({ stem }) => lower.indexOf(stem)).filter((at) => at >= 0), section.length);
  const from = first === section.length ? 0 : Math.max(0, first - 80);
  let text = section.slice(from, from + EXCERPT);
  if (from > 0) text = text.replace(/^\S*\s/, '… ');
  if (from + EXCERPT < section.length) text = text.replace(/\s\S*$/, ' …');
  return text.replace(/\s+/g, ' ').trim();
}

// Reading

/** The Markdown twin of a page, whose address src/lib/markdown-path.mjs describes. The headings count from its start. */
const readTwin = async (read: Read, [path]: Page) => (await read(path === '/' ? '/index.md' : `${path.slice(0, -1)}.md`)).trim();

/** The page a path or an address of this site names. Only compared with the known pages, never fetched. */
function findPage(about: About, list: string, given: string): { page: Page; id: string } | undefined {
  let url: URL;
  try {
    url = new URL(given.trim(), `${about.site}/`);
  } catch {
    return undefined;
  }
  const own = new URL(about.site).hostname;
  if (!/^https?:$/.test(url.protocol) || (url.hostname !== own && url.hostname !== `www.${own}`)) return undefined;
  const path = `${url.pathname.replace(/(?:\/index)?(?:\.md|\.html)$/, '').replace(/\/+$/, '')}/`;
  const start = `[${JSON.stringify(path)},`;
  const at = list.startsWith(start) ? 0 : list.indexOf(`\n${start}`) + 1;
  if (!list.startsWith(start, at)) return undefined;
  const end = list.indexOf('\n', at);
  return { page: JSON.parse(list.slice(at, end < 0 ? undefined : end)) as Page, id: url.hash.slice(1) };
}

async function readPage(about: About, read: Read, { path, section, offset = 0 }: Args): Promise<Result> {
  if (!isText(path, MAX_PATH)) return mistake(`path must be text of 1 to ${MAX_PATH} characters, such as /docs/teams/.`);
  if (section !== undefined && !isText(section, MAX_PATH)) return mistake(`section must be text of 1 to ${MAX_PATH} characters.`);
  if (!isCount(offset, 0, Number.MAX_SAFE_INTEGER)) return mistake('offset must be a whole number, 0 or more.');
  const found = findPage(about, await read(PAGES), path);
  if (!found) return mistake(`There is no such page on ${about.site}. Call list_pages for every path, or search_docs to find one.`);

  const { page } = found;
  const [, title, , , headings] = page;
  const wanted = (section ?? found.id).trim().replace(/^#+\s*/, '').toLowerCase();
  const at = wanted ? headings.findIndex(([, id, words]) => id === wanted || words.toLowerCase() === wanted) : -1;
  if (section !== undefined && at < 0) {
    const names = headings.map(([, id, words]) => `- ${words} (${id})`);
    return mistake(names.length ? `This page has no such section. Its sections:\n${names.join('\n')}` : 'This page has no sections. Leave section out.');
  }

  const heading = headings[at];
  const next = heading && headings.slice(at + 1).find(([level]) => level <= heading[0]);
  const whole = await readTwin(read, page);
  const text = heading ? whole.slice(heading[3], next?.[3]).trim() : whole;
  if (offset > 0 && offset >= text.length) return mistake(`offset is past the end: there are ${text.length} characters.`);

  let end = Math.min(offset + PART, text.length);
  if (end < text.length) {
    const line = text.lastIndexOf('\n', end);
    if (line > offset + PART / 2) end = line + 1;
  }
  const head = [
    `Title: ${title}`,
    `URL: ${address(about, page, heading)}`,
    ...(offset > 0 || end < text.length ? [`Characters: ${offset} to ${end} of ${text.length}`] : []),
    ...(end < text.length ? [`More: call read_page again with the same path${heading ? ' and section' : ''} and offset ${end}`] : []),
  ];
  return answer(`${head.join('\n')}\n\n---\n\n${text.slice(offset, end)}`);
}

async function listPages(about: About, read: Read, { section }: Args): Promise<Result> {
  if (section !== undefined && !about.groups.includes(section as string)) return mistake(`section must be one of: ${about.groups.join(', ')}.`);
  const groups = section === undefined ? about.groups : [section as string];
  const all = (await read(PAGES)).split('\n').map((line) => JSON.parse(line) as Page);
  const lists = groups.map((group) => {
    const pages = all.filter((page) => page[3] === group);
    return `## ${group}\n\n${pages.map(([path, title, description]) => `- ${path}: ${title}. ${description}`).join('\n')}`;
  });
  return answer(lists.join('\n\n'));
}
