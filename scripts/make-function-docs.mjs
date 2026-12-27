// Writes the function reference, src/content/docs/docs/reference/functions/, from a copy of the product's
// function catalog, src/data/function-catalog.json. It also writes the lists of names in
// src/data/functions.json, which the home page shows. The same catalog always gives the same files.
//
//   npm run functions
//
// What a page says comes from the catalog. The two lists below hold the exceptions: sentences of the catalog
// that need other words here, and facts from the product's docs. A sentence that the catalog no longer has
// stops the script, so that neither list can go stale.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { catalog, categories, functions, inTables, isCalculated, isReviewed, isUnavailable, root, slugOf } from '../src/lib/function-catalog.mjs';

const out = new URL(`../src/content/docs/${root}/`, import.meta.url);
const calculated = functions.filter(isCalculated), reviewed = functions.filter(isReviewed), unavailable = functions.filter(isUnavailable);
const unlisted = functions.filter((f) => !isCalculated(f) && !isUnavailable(f));

/* ---------------- words ---------------- */

// Sentence of the catalog -> Markdown for the page. null leaves it out.
const rewrites = {
  // Terms of the test suite.
  'Counts characters, not bytes (BMP tested).': 'Counts characters, not bytes. Emoji are not tested.',
  'One-dimensional range, or one-dimensional inline array with the local patch.': 'One-dimensional range, or one-dimensional inline array.',
  'TRUE skips empty cells and empty text (Alephgrid contract for scalar empty text); FALSE keeps them as empty items.': '`TRUE` skips empty cells and empty text; `FALSE` keeps them as empty items.',
  'Values of the row and of earlier columns, with sheet-engine coercion and error rules.': 'It reads values of the row and of earlier columns. Types are converted and errors are handled as in a sheet.',
  'Values of the row, or whole columns of one table.': 'It reads values of the row, or whole columns of one table.',
  'Whole columns of one table.': 'It reads whole columns of one table.',
  'Whole columns of one table; criteria as the sheet engine reads them.': 'It reads whole columns of one table. Criteria work as in a sheet.',
  // Formulas inside a sentence.
  'A number format such as 0%, #,##0.00 or yyyy-mm-dd.': 'A number format such as `0%`, `#,##0.00` or `yyyy-mm-dd`.',
  'A whole column INDEX(T[c], n) or table INDEX(T, n, column) with the column written in the formula; row 0 or below gives #VALUE! (a table cell holds one value), past the end #REF!.':
    'It reads a whole column, `INDEX(T[c], n)`, or a table, `INDEX(T, n, column)`, with the column written in the formula. Row 0 or below gives `#VALUE!`, because a table cell holds one value. A row past the end gives `#REF!`.',
  'Type 0 (exact; text values are wildcard patterns), 1 and -1 over a column sorted ascending/descending without blanks or errors (otherwise #N/A); positions count rows in table order; a blank value gives #N/A.':
    'Type 0 is an exact match, and text values are wildcard patterns. Types 1 and -1 need a column sorted ascending or descending, without blanks or errors; otherwise the result is `#N/A`. Positions count rows in table order. A blank value gives `#N/A`.',
  'Exact (FALSE; text values are wildcard patterns) or approximate (TRUE or omitted: the last row whose first-column key is at most the value, in a first column sorted ascending without blanks or errors; otherwise #N/A).':
    'With `FALSE` the match is exact, and text values are wildcard patterns. With `TRUE`, or without the argument, it is approximate: the last row whose key in the first column is at most the value. The first column must then be sorted ascending, without blanks or errors; otherwise the result is `#N/A`.',
  "match_mode 0 (exact), -1/1 (exact or next smaller/larger, in the sheet engine's comparison order) and 2 (wildcards), from the first or last row (search_mode 1/-1); lookup and return arrays are columns of one table, or exact multi-key conditions such as (T[a]=x)*(T[b]=y). Binary search (search_mode 2/-2) is refused.":
    '`match_mode` can be 0 (exact), -1 or 1 (exact or next smaller, exact or next larger) and 2 (wildcards). `search_mode` can be 1 or -1, from the first or the last row; binary search, 2 or -2, is refused. The lookup and return arrays are columns of one table. An exact lookup can also use several keys, such as `(T[a]=x)*(T[b]=y)`.',
  'match_mode 0, -1, 1 and 2 from the first or last row, as XLOOKUP; positions count rows in table order. Binary search is refused.':
    '`match_mode` can be 0, -1, 1 and 2, from the first or the last row, as in `XLOOKUP`. Positions count rows in table order. Binary search is refused.',
  // The product's docs are newer than the catalog here (FORMULA_GAPS.md, UPSTREAM.md).
  "An empty cell returns 0 here, which differs from Microsoft's documented empty-string rule (known gap).": 'An empty cell returns 0.',
  'Empty cells: same known gap as IFERROR.': 'An empty cell returns 0.',
  'Multi-column result spills are not certified.': 'With several columns or rows, the whole matching row or column is returned.',
  'Zero (whole row/column spill) is not certified.': 'With row 0, the whole column is returned and fills the cells below.',
  'Local alephgrid-compat-1 supports one-dimensional inline lookup arrays with equally shaped array/range results. Range lookup with inline result arrays and multi-column result spills remain unsupported.':
    'An inline lookup array must be one-dimensional, and its result must have the same shape. A range as the lookup with an inline array as the result is not supported.',
  // Limitations that every page states in one sentence of its own.
  'Registry recognition is not a full Excel/Sheets compatibility guarantee.': null,
  'Spreadsheet-style references to DuckDB tables are not supported.': null,
  'Reviewed in F.10 (P1): the cited cases are verified; other modes are not certified.': null,
  'The cited cases are verified; other modes are not certified.': null,
  'Original IronCalc 0.9.1 defect covered by local alephgrid-compat-1 regression; other modes remain uncertified.':
    'IronCalc, the engine that Alephgrid uses, gave a wrong result in one case here. Alephgrid [corrects it](../../formulas/#fixed-by-the-local-patch), and a test keeps it correct.',
};
const used = new Set();

// Facts about single functions, from docs/FORMULA_GAPS.md and docs/TABLE_FORMULAS.md of the product.
const anyArgument = (stop) => `In a table formula, it evaluates every argument and returns the first error, even after a deciding \`${stop}\`. In a sheet, it [stops at the deciding value](../../formulas/#and-and-or-with-an-error-after-the-deciding-value).`;
const duplicates = 'For a sorted lookup with several equal keys, a table formula returns the last of them. In a sheet, it can be [any of them](../../formulas/#sorted-lookups-over-duplicate-keys).';
const spillsTable = (form) => `In a sheet cell, it can read whole columns of one table, or the whole table, as in \`${form}\`. The result can have at most 10,000 cells.`;
const tableNotes = {
  AND: anyArgument('FALSE'),
  OR: anyArgument('TRUE'),
  IF: '`value_if_false` is required, unless the result is a logical value.',
  MATCH: duplicates,
  VLOOKUP: duplicates,
  FILTER: spillsTable('=FILTER(orders[amount], orders[region]="West", "none")'),
  SORT: `${spillsTable('=SORT(UNIQUE(orders[region]))')} Over a table, \`by_col\` is refused.`,
  TAKE: `${spillsTable('=TAKE(SORT(orders, 3, -1), 10)')} Over a table, \`columns\` is refused.`,
  UNIQUE: `${spillsTable('=SORT(UNIQUE(orders[region]))')} Over a table, \`by_col\` and \`exactly_once\` are refused.`,
};
const limits = {
  TEXTJOIN: 'Skipping empty text that is typed as an argument is a rule of Alephgrid. It has not been compared with Excel.',
};

// Where an expected result comes from, by the start of the catalog's "oracle".
const origins = [
  [/^Hand-calculated /, 'calculated by hand'],
  [/^(Counted on the calendar|Calendar facts )/, 'counted on the calendar'],
  [/^Calculated with Python cmath/, 'calculated with a separate program'],
  [/^Microsoft Excel .*function reference/, 'taken from the documented Excel rule'],
  [/^Observed Excel /, 'taken from recorded output of Excel'],
  [/^The rule of the function in docs\//, 'taken from the documentation of Alephgrid'],
];

/* ---------------- Markdown ---------------- */

const code = (text) => `\`${text}\``;
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
const sentence = (text) => (/[.!?…]$/.test(text) ? text : `${text}.`);
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// Values, formulas, error codes and names in capitals become code; the rest is escaped.
const CODE = /\{[^}]*\}|LAMBDA\([^)]*\)|"[^"]*"|#(?:N\/A|DIV\/0!|[A-Z]+[!?])|\b[A-Z][A-Z0-9]*(?:\.[A-Z]+)?[A-Z0-9]\b|\b[a-z]+(?:_[a-z0-9]+)+\b|(?<=^|\s)[*?~](?=[\s.,;]|$)/g;
const notCode = new Set(['ASCII', 'BMP', 'ISO']);
function plain(text) {
  let html = '', at = 0;
  const escape = (part) => {
    if (part.includes('"')) throw new Error(`A quotation mark outside code: ${text}`);
    return part.replace(/[\\`*_[\]<>|~#&]/g, '\\$&');
  };
  for (const match of text.matchAll(CODE)) {
    if (notCode.has(match[0])) continue;
    html += escape(text.slice(at, match.index)) + code(match[0]);
    at = match.index + match[0].length;
  }
  return html + escape(text.slice(at));
}
/** A text of the catalog as Markdown, with the sentences of `rewrites` replaced. */
function prose(text) {
  const parts = [];
  let rest = text;
  for (const [from, to] of Object.entries(rewrites)) {
    const at = rest.indexOf(from);
    if (at < 0 || (at > 0 && rest[at - 1] !== ' ')) continue;
    used.add(from);
    parts.push(rest.slice(0, at), to);
    rest = rest.slice(at + from.length);
  }
  parts.push(rest);
  return parts.map((part, i) => (i % 2 ? part : part?.trim() && plain(part.trim()))).filter(Boolean).join(' ');
}

const table = (heads, rows) => [`| ${heads.join(' | ')} |`, `|${heads.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n');
/** A table with a class for its widths, in custom.css. The blank lines keep the inside Markdown. */
const wide = (kind, ...parts) => `<div class="${kind}">\n\n${table(...parts)}\n\n</div>`;
const files = new Map();
function page(slug, title, description, blocks) {
  files.set(`${slug}.md`, [
    '---',
    '# Generated by scripts/make-function-docs.mjs from src/data/function-catalog.json. Do not edit: change those, then run "npm run functions".',
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    'editUrl: false',
    '---',
    '',
    `${blocks.flat().filter(Boolean).join('\n\n')}\n`,
  ].join('\n'));
}

/* ---------------- one function ---------------- */

const fixture = new Map(catalog.fixture.map(({ row, column, value }) => [`${'ABCDEFGH'[column]}${row + 1}`, value]));

/** The cells of the test sheet that the formulas read, as a table with the letters of the columns. */
function sampleCells(formulas) {
  const columns = new Set();
  let last = 0;
  for (const formula of formulas) {
    for (const [, from, top, to = from, bottom = top] of formula.replace(/"[^"]*"/g, '""').matchAll(/\b([A-H])(\d)(?::([A-H])(\d))?\b/g)) {
      for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c += 1) columns.add(String.fromCharCode(c));
      last = Math.max(last, Number(top), Number(bottom));
    }
  }
  if (!columns.size) return [];
  const letters = [...columns].sort();
  const show = (value) => (value === undefined ? 'empty' : /^[='*]/.test(value) || /[*?]/.test(value) ? code(value) : plain(value).replaceAll('`', ''));
  const rows = Array.from({ length: last }, (_, i) => [String(i + 1), ...letters.map((letter) => show(fixture.get(`${letter}${i + 1}`)))]);
  const has = (value) => rows.some((row) => row.includes(code(value)));
  const notes = [has("'2") && "The apostrophe in `'2` makes it text, not a number.", has('=NA()') && '`=NA()` gives the error `#N/A`.', has('=""') && '`=""` gives empty text.'];
  return [
    'The formulas below read these cells:',
    wide('cells', ['Row', ...letters], rows),
    notes.filter(Boolean).join(' '),
  ];
}

function functionPage(f) {
  const category = categories.find((c) => c.reviewed.includes(f));
  const passed = f.verification_cases.filter((c) => c.status === 'verified'), gaps = f.verification_cases.filter((c) => c.status === 'known_gap');
  if (passed.length + gaps.length !== f.verification_cases.length) throw new Error(`${f.name}: a case with a status that this script does not know`);

  // The example of the catalog reads one cell of an array where the function gives several.
  const ofFirstCell = (formula) => /^=INDEX\(.*,1,1\)$/.test(formula) && f.name !== 'INDEX';
  const seen = new Set();
  const examples = [
    ...f.examples.map((e) => ({ ...e, mode: ofFirstCell(e.formula) ? 'first cell of the result' : 'basic use' })).filter((e) => !ofFirstCell(e.formula) || !passed.some((c) => c.spill)),
    ...passed,
    ...f.examples.map((e) => ({ ...e, mode: 'first cell of the result' })).filter((e) => ofFirstCell(e.formula)),
  ].filter(({ formula }) => !seen.has(formula) && seen.add(formula));
  // A table shows several spaces in a row as one, so a formula with them gets a box of its own.
  const spaced = examples.filter((e) => / {2}/.test(e.formula)), rows = examples.filter((e) => !spaced.includes(e));
  const several = examples.some((e) => e.spill && /[,;]/.test(e.expected));
  const result = (value) => (value === '' ? 'empty text' : code(value));

  const counts = new Map();
  for (const { id, oracle } of passed) {
    const origin = origins.find(([start]) => start.test(oracle));
    if (!origin) throw new Error(`${id}: no words for the origin "${oracle}"`);
    counts.set(origin[1], (counts.get(origin[1]) ?? 0) + 1);
  }
  const from = [...counts].map(([words, n]) => (counts.size === 1 ? words : `${n} ${n === 1 ? 'was' : 'were'} ${words}`));

  page(slugOf(f.name), `${f.name} function`, `${sentence(f.summary)} Syntax, arguments, checked examples and limits of ${f.name} in Alephgrid.`, [
    `${sentence(prose(f.summary))} It is one of the [${category.title.toLowerCase()}](../${category.slug}/).`,
    '## Syntax',
    `\`\`\`text\n${f.signature}\n\`\`\``,
    f.signature.includes('[') && 'Arguments in square brackets are optional.',
    '## Arguments',
    table(['Argument', 'Rules'], f.arguments.map((a) => [code(a.name), prose(a.rule)])),
    '## Examples',
    sampleCells(examples.map((e) => e.formula)),
    spaced.map((e) => [`${capital(plain(e.mode))}, with the result ${result(e.expected)}:`, `\`\`\`text\n${e.formula}\n\`\`\``]).flat(),
    wide('formulas', ['Formula', 'Result', 'Shows'], rows.map((e) => [code(e.formula), result(e.expected), capital(plain(e.mode))])),
    several && 'Where the result fills several cells, a comma separates columns and a semicolon separates rows.',
    '## In table formulas',
    inTables(f)
      ? [`${f.name} works in [table formulas](../../../table-formulas/). ${prose(f.table_modes)}`, tableNotes[f.name]]
      : [`${f.name} does not work in the calculated columns of a table, which use [table formulas](../../../table-formulas/).`, tableNotes[f.name]],
    '## Limits',
    [
      ...f.limitations.map(prose),
      limits[f.name],
      `Only the inputs on this page are checked. For other inputs, ${f.name} can differ from Excel.`,
    ].filter(Boolean).map((line) => `- ${line}`).join('\n'),
    gaps.length > 0 && [
      '## Known differences',
      `${gaps.length === 1 ? 'This formula does' : 'These formulas do'} not give the result that Excel documents:`,
      wide('formulas', ['Formula', 'Result in Excel', 'Shows'], gaps.map((c) => [code(c.formula), result(c.expected), capital(plain(c.mode))])),
      gaps.some((c) => /\bF\d/.test(c.formula)) && gaps.filter((c) => /\bF\d/.test(c.formula)).map((c) => {
        const cell = c.formula.match(/\bF\d/)[0], value = fixture.get(cell);
        return `Cell ${cell} ${value === undefined ? 'is empty' : `holds ${value}`}.`;
      }).join(' '),
      'Dates before 1 March 1900 are numbered in another way here. [Formula compatibility](../../formulas/#dates-before-1900-03-01) has the results and the reason.',
    ],
    '## How it is checked',
    [
      `${capital(plural(passed.length, 'case'))} of ${f.name} ${passed.length === 1 ? 'is' : 'are'} checked in a sheet, before and after the workbook is closed and opened again.`,
      `${from.length > 1 ? `Of the expected results, ${from.slice(0, -1).join(', ')} and ${from.at(-1)}` : `The expected results were ${from[0]}`}. They never come from the output of Alephgrid.`,
      inTables(f) && `${capital(plural(f.table_evidence.length, 'more test'))} ${f.table_evidence.length === 1 ? 'covers' : 'cover'} it in table formulas.`,
    ].filter(Boolean).join(' '),
  ].flat(2));
}

/* ---------------- a category, and the index ---------------- */

const link = (f, up = '../') => `[${f.name}](${up}${slugOf(f.name)}/)`;
const names = (list) => list.map((f) => code(f.name)).join(', ');

function categoryPage(c) {
  const rest = c.calculated.filter((f) => !isReviewed(f)), tables = rest.filter(inTables);
  const parts = [
    c.calculated.length && plural(c.calculated.length, 'function'),
    c.reviewed.length && `${c.reviewed.length} with a reviewed description`,
    c.unavailable.length && `${c.unavailable.length} more that ${c.unavailable.length === 1 ? 'is' : 'are'} not available`,
  ].filter(Boolean);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  page(c.slug, c.title, `The ${c.title[0].toLowerCase()}${c.title.slice(1)} of Alephgrid: ${list}.`, [
    `Alephgrid calculates ${plural(c.calculated.length, 'function')} in this category. [About the reference](../) says what each status means.`,
    c.reviewed.length > 0 && [
      '## Reviewed',
      'Each of these has a page with its arguments, examples and limits.',
      wide('functions', ['Function', 'What it does', 'Table formulas'], c.reviewed.map((f) => [link(f), `${sentence(prose(f.summary))}<br>${code(f.signature)}`, inTables(f) ? 'Yes' : 'No'])),
    ],
    rest.length > 0 && [
      '## Calculated, not yet reviewed',
      `Alephgrid calculates ${rest.length === 1 ? 'this function' : `these ${rest.length} functions`}. ${rest.length === 1 ? 'Its' : 'Their'} syntax and description are not yet reviewed, so only the ${rest.length === 1 ? 'name is' : 'names are'} listed. The [formula scoreboard](https://github.com/alephgrid/alephgrid/blob/main/docs/FORMULA_SCOREBOARD.md) has the test results of each.`,
      names(rest),
    ],
    tables.length > 0 && [
      `${tables.length === 1 ? 'One of them works' : `${tables.length} of them work`} in [table formulas](../../../table-formulas/) too:`,
      table(['Function', 'In table formulas'], tables.map((f) => [code(f.name), prose(f.table_modes)])),
    ],
    c.unavailable.length > 0 && [
      '## Not available',
      `Alephgrid knows ${c.unavailable.length === 1 ? 'this name' : 'these names'}. A formula that uses ${c.unavailable.length === 1 ? 'it' : 'one'} is kept, and always gives an error that says why.`,
      table(['Function', 'Why'], c.unavailable.map((f) => {
        const reason = f.summary.match(/^Not available: (.+)$/)?.[1];
        if (!reason) throw new Error(`${f.name}: no reason`);
        return [code(f.name), capital(prose(reason))];
      })),
    ],
  ].flat(2));
}

function indexPage() {
  const cases = reviewed.flatMap((f) => f.verification_cases), verified = cases.filter((c) => c.status === 'verified');
  const tables = calculated.filter(inTables);
  page('index', 'Function reference', `Every function of Alephgrid by category: ${calculated.length} that it calculates, ${reviewed.length} with syntax, arguments and checked examples, and ${unavailable.length} that are not available.`, [
    `Alephgrid calculates ${calculated.length} functions in sheets. This reference lists all of them by category. ${reviewed.length} have a page of their own, with syntax, arguments, examples and limits. The pages are generated from the function catalog of the product, the same one that **Function help** (Shift+F3) shows in a workbook.`,
    '## Categories',
    table(['Category', 'Calculated', 'Reviewed', 'Not available'], [
      ...categories.map((c) => [`[${c.label}](./${c.slug}/)`, c.calculated.length, c.reviewed.length, c.unavailable.length]),
      ['**All**', `**${calculated.length}**`, `**${reviewed.length}**`, `**${unavailable.length}**`],
    ]),
    '## Reviewed functions',
    reviewed.map((f) => link(f, './')).join(', '),
    '## What each status means',
    [
      `- **Calculated:** Alephgrid works out the result in a sheet. This does not say that every input gives the same result as in Excel. [Formula compatibility](../formulas/) has the tests and the known gaps.`,
      `- **Reviewed:** the syntax, the arguments and the examples were checked. The formula bar suggests these ${reviewed.length} functions as you type.`,
      `- **Not yet reviewed:** Alephgrid calculates the function, but its description is not checked. The reference gives only its name.`,
      `- **Not available:** ${unavailable.length} functions need the network or another program. Alephgrid knows their names and always answers with an error that says why.`,
      `- **Table formulas:** ${tables.length} functions also work in [table formulas](../../table-formulas/), the formulas of the calculated columns of a table.`,
    ].join('\n'),
    `The catalog has ${unlisted.length} more names, from other spreadsheet programs, that Alephgrid does not know. They are not listed here.`,
    '## How to read a function page',
    [
      '- **Syntax** shows the arguments in order. Square brackets mark an optional argument, and … means that more of the same can follow.',
      '- **Arguments** gives the rules of each one: what it accepts, what is converted and which errors it gives.',
      '- **Examples** are formulas with their results. Many read a few sample cells, which the page shows first.',
      '- **In table formulas** says whether the function works there, and how.',
      '- **Limits** names what is not supported or not checked.',
      `- **How it is checked** counts the tests. The ${reviewed.length} pages have ${cases.length} cases together: ${verified.length} give the expected result, and ${cases.length - verified.length} are known differences, shown on their pages.`,
    ].join('\n'),
  ]);
}

/* ---------------- write ---------------- */

indexPage();
categories.forEach(categoryPage);
reviewed.forEach(functionPage);
if (files.size !== 1 + categories.length + reviewed.length) throw new Error('Two pages have the same address');
const stale = Object.keys(rewrites).filter((text) => !used.has(text));
if (stale.length) throw new Error(`Not in the catalog any more:\n${stale.join('\n')}`);
const unknown = [...Object.keys(tableNotes), ...Object.keys(limits)].filter((name) => !reviewed.some((f) => f.name === name));
if (unknown.length) throw new Error(`Not a reviewed function: ${unknown.join(', ')}`);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [name, text] of files) writeFileSync(new URL(name, out), text);

const lists = new URL('../src/data/functions.json', import.meta.url);
const { comment } = JSON.parse(readFileSync(lists, 'utf8'));
writeFileSync(lists, `${JSON.stringify({ comment, reviewed: reviewed.map((f) => f.name), names: calculated.map((f) => f.name) }, null, 1)}\n`);

console.log(`${files.size} pages: the index, ${categories.length} categories, ${reviewed.length} functions`);
