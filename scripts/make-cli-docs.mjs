// Writes the page "Every server option", src/content/docs/docs/reference/options.md, from a copy of what
// `alephgrid --help` prints, src/data/cli-help.txt. The same help text always gives the same page.
//
//   alephgrid --help > src/data/cli-help.txt     (with the released program, and no ALEPHGRID_ variable set)
//   npm run options
//
// Nothing on the page is written by hand: the words are the program's own.
import { readFileSync, writeFileSync } from 'node:fs';

const help = readFileSync(new URL('../src/data/cli-help.txt', import.meta.url), 'utf8');
const { current } = JSON.parse(readFileSync(new URL('../src/data/releases.json', import.meta.url), 'utf8'));
const lines = help.split('\n');
const start = lines.indexOf('Options:');
if (start < 0) throw new Error('cli-help.txt has no "Options:" line');

/* ---------------- read ---------------- */

const head = /^\s+(?:-\w, )?(--[a-z][a-z0-9-]*)(?: (.+))?$/;
const options = [];
let option = null;
for (const line of lines.slice(start + 1)) {
  const m = line.match(head);
  if (m && line.search(/\S/) <= 6) {
    option = { flag: m[1], value: m[2] ?? '', text: [] };
    options.push(option);
  } else if (option) option.text.push(line.trim());
}

function parse(o) {
  const out = { ...o, says: [], values: [], env: null, fallback: null };
  let inValues = false, paragraph = [];
  const flush = () => { if (paragraph.length) out.says.push(paragraph.join(' ')); paragraph = []; };
  for (const line of o.text) {
    let m;
    if (line === '') { flush(); continue; }
    if ((m = line.match(/^\[env: ([A-Z0-9_]+)(=.*)?\]$/))) {
      if (m[2] && m[2] !== '=') throw new Error(`${o.flag}: the help text holds a value of ${m[1]}; unset it and make the file again`);
      out.env = m[1]; continue;
    }
    if ((m = line.match(/^\[default: (.*)\]$/))) { out.fallback = m[1]; continue; }
    if ((m = line.match(/^\[possible values: (.*)\]$/))) { out.values = m[1].split(', ').map((name) => ({ name })); continue; }
    if (line === 'Possible values:') { flush(); inValues = true; continue; }
    if (inValues && (m = line.match(/^- ([\w-]+):\s*(.*)$/))) { out.values.push({ name: m[1], says: m[2] }); continue; }
    if (inValues && out.values.length && !line.startsWith('[')) { out.values.at(-1).says += ` ${line}`; continue; }
    paragraph.push(line);
  }
  flush();
  return out;
}

/* ---------------- write ---------------- */

// Text of the help, safe in Markdown: what is in backticks stays, and < > outside them cannot start a tag.
const safe = (text) => text.split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : part.replace(/</g, '&lt;').replace(/>/g, '&gt;'))).join('');
const code = (text) => (text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``);

const parsed = options.map(parse).filter((o) => !['--help', '--version'].includes(o.flag));
const body = parsed.map((o) => {
  const facts = [];
  if (o.env) facts.push(`Variable: \`${o.env}\``);
  else facts.push('Flag only');
  if (o.fallback !== null && o.fallback !== '') facts.push(`Default: ${code(o.fallback)}`);
  const values = o.values.length
    ? (o.values.some((v) => v.says)
      ? `\n\n${o.values.map((v) => `- \`${v.name}\`${v.says ? `: ${safe(v.says)}` : ''}`).join('\n')}`
      : `\n\nValues: ${o.values.map((v) => `\`${v.name}\``).join(', ')}.`)
    : '';
  // Some options have no sentence in the help: their name says it all.
  const says = o.says.length ? `${o.says.map(safe).join('\n\n')}${values}\n\n` : (values ? `${values.trim()}\n\n` : '');
  return `### ${code(`${o.flag}${o.value ? ` ${o.value}` : ''}`)}\n\n${says}${facts.join(' · ')}`;
}).join('\n\n');

const page = `---
title: Every server option
description: All ${parsed.length} options of the alephgrid server in ${current.version}, in the words of its own help text, each with its environment variable and default.
tableOfContents:
  maxHeadingLevel: 2
---

This page lists all ${parsed.length} options of \`alephgrid\` ${current.version}. It is made from what \`alephgrid --help\` prints, so the words
are the program's own. [CLI and configuration](../cli/) explains the options most people need, in groups, and the other
commands of the program.

An option is set as a flag, \`--port 8080\`, or as its variable in the environment, \`ALEPHGRID_PORT=8080\`. When both are
given, the flag wins. Put passwords and secrets in the environment, not in flags.

Your version prints its own list with \`alephgrid --help\`.

## Options

${body}
`;
writeFileSync(new URL('../src/content/docs/docs/reference/options.md', import.meta.url), page);
console.log(`${parsed.length} options written to docs/reference/options.md`);
