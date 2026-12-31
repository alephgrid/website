// Turns the HTML of a page into plain Markdown. The packages below come with Astro and Starlight.
import type { Element, ElementContent, Root } from 'hast';
import type { Root as Markdown } from 'mdast';
import { matches, select, selectAll } from 'hast-util-select';
import { toString } from 'hast-util-to-string';
import { gfmStrikethroughToMarkdown } from 'mdast-util-gfm-strikethrough';
import { gfmTableToMarkdown } from 'mdast-util-gfm-table';
import rehypeParse from 'rehype-parse';
import rehypeRemark from 'rehype-remark';
import remarkStringify from 'remark-stringify';
import { unified } from 'unified';
import { remove } from 'unist-util-remove';
import { visit } from 'unist-util-visit';

// Controls, decoration and text that only makes sense next to a control.
const drop = [
  '[aria-hidden="true"]', 'script', 'style', 'link', 'form', 'button', '[role="tablist"]', '[role="scrollbar"]',
  '.sl-anchor-link', '.sr-only', '.only-light', '.codebar', '.wire', '.swipe', '.over', '.win > .title', '.run .d', '.sys', '.other', '[data-said]',
];

const el = (tagName: string, children: ElementContent[], properties: Element['properties'] = {}): Element =>
  ({ type: 'element', tagName, properties, children });
const text = (value: string): ElementContent => ({ type: 'text', value });
const elements = (node: Element) => node.children.filter((child): child is Element => child.type === 'element');
const isBlock = (node: ElementContent) => node.type === 'element' && ['p', 'ul', 'ol', 'pre', 'dl', 'div', 'table'].includes(node.tagName);

/** "**Label:** the rest", with the first paragraph of the rest on the same line. */
const labelled = (label: ElementContent[], rest: ElementContent[]): ElementContent[] => {
  const body = rest.filter((node) => node.type !== 'text' || node.value.trim());
  const start = [el('strong', [...label, text(':')]), text(' ')];
  const [first, ...others] = body;
  if (first?.type === 'element' && first.tagName === 'p') return [el('p', [...start, ...first.children]), ...others];
  const inline = body.findIndex(isBlock);
  const end = inline < 0 ? body.length : inline;
  return [el('p', [...start, ...body.slice(0, end).flatMap((node, i) => (node.type === 'element' && body[i - 1]?.type === 'element' ? [text(' '), node] : [node]))]), ...body.slice(end)];
};

const codeBlock = (code: string, language?: string) =>
  el('pre', [el('code', [text(code)], language ? { className: [`language-${language}`] } : {})]);

function simplify(tree: Root, page: string) {
  const all = (selector: string) => selectAll(selector, tree);

  // Before anything is dropped: names that live in a tab, a caption or a button.
  for (const panel of all('[role="tabpanel"]')) {
    const tab = select(`#${panel.properties.ariaLabelledBy}`, tree);
    const name = tab && toString(select('b', tab) ?? tab);
    if (name) panel.children.unshift(el('p', [el('strong', [text(name)])]));
    delete panel.properties.hidden;
  }
  for (const cell of all('td, th')) {
    cell.children = cell.children.flatMap((child) => (child.type === 'element' && child.tagName === 'button' ? child.children : [child]));
  }
  for (const icon of all('[role="img"][aria-label]')) icon.children = [text(String(icon.properties.ariaLabel))];

  // Code boxes: one text node each, without the prompt signs that Copy leaves out as well.
  for (const box of all('.expressive-code')) {
    const pre = select('pre', box)!;
    const lines = selectAll('.ec-line', pre).map((line) => toString(line).replace(/\n$/, ''));
    box.children = [codeBlock(lines.join('\n'), String(pre.properties.dataLanguage ?? ''))];
    box.properties = {};
  }
  for (const box of all('.code')) {
    const code = select('pre code', box);
    if (!code) continue;
    code.children = code.children.filter((child) => child.type !== 'element' || !matches('span.d', child));
    box.children = [codeBlock(toString(code), 'sh')];
  }
  for (const pre of all('pre.sql')) pre.children = codeBlock(toString(pre), 'sql').children;

  // The list of function names is one long run of bold and italic words.
  for (const wall of all('.wall')) wall.children = [text(elements(wall).map((name) => toString(name)).join(', '))];

  const dropped = new Set<unknown>(all(drop.join(',')));
  remove(tree, (node) => node.type === 'comment' || dropped.has(node));

  // A chip is a small label in front of a sentence.
  for (const node of all('*')) {
    const at = node.children.findIndex((child) => child.type === 'element' && matches('.chip', child));
    if (at < 0 || !node.children.slice(at + 1).some((child) => 'children' in child ? toString(child).trim() : child.type === 'text' && child.value.trim())) continue;
    (node.children[at] as Element).children.push(text(':'));
    node.children.splice(at + 1, 0, text(' '));
  }
  // Buttons that are links, in a row: a list.
  for (const row of all('.act')) {
    row.tagName = 'ul';
    row.children = elements(row).map((child) => el('li', [child]));
  }
  for (const list of all('dl')) {
    list.tagName = 'ul';
    list.children = elements(list).map((pair) => {
      const [name, ...values] = elements(pair);
      return el('li', labelled(name!.children, values.flatMap((value) => value.children)));
    });
  }
  // Rows with a name in the first span.
  for (const row of all('ul.dl > li, ul.alts > li, ol.bars > li')) {
    const [name, ...values] = elements(row);
    row.children = labelled(name!.children, values);
  }
  for (const bar of all('.fbar')) bar.children = labelled([text(toString(elements(bar)[0]!))], elements(bar).slice(1));
  for (const line of all('.fline')) line.children = [el('code', [text(toString(line))])];
  for (const line of all('.meta')) line.children = [text(elements(line).map((part) => toString(part)).join('. '))];
  for (const name of all('li > h3, li > h4')) {
    name.tagName = 'p';
    name.children = [el('strong', name.children)];
  }
  // Here the picture comes before the heading it belongs to.
  for (const section of all('section.data')) section.children.reverse();
  for (const quote of all('.starlight-aside')) {
    const body = select('.starlight-aside__content', quote);
    quote.tagName = 'blockquote'; // its title is hidden from readers of the page, so take the label
    quote.children = [el('p', [el('strong', [text(String(quote.properties.ariaLabel))])]), ...(body?.children ?? [])];
  }
  for (const node of all('*')) {
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'element' || child.tagName !== 'table') return [child];
      const caption = select('caption', child);
      return caption ? [el('p', [text(`${toString(caption).split('. ')[0]!.replace(/\.$/, '')}:`)]), child] : [child];
    });
  }
  // A clip becomes a link to its file, named by its description, after the picture of its final state.
  // The caption follows as its own paragraph.
  for (const video of all('video')) {
    const file = select('source[type="video/mp4"]:not([media])', video)?.properties.src;
    video.tagName = 'p';
    video.children = file ? [el('a', [text(`Video: ${video.properties.ariaLabel}`)], { href: file })] : [];
    video.properties = {};
  }
  for (const caption of all('.capture > figcaption')) caption.tagName = 'div';
  for (const node of all('[href]')) node.properties.href = new URL(String(node.properties.href), page).href;
  for (const node of all('[src]')) node.properties.src = new URL(String(node.properties.src), page).href;
  // An empty alt text marks a picture as decoration.
  remove(tree, (node) => node.type === 'element' && matches('img[alt=""]', node as Element));
}

export async function htmlToMarkdown(html: string, page: string): Promise<string> {
  const file = await unified()
    // Tables and strikethrough only: the rest of GFM would escape every plain web address.
    .data('toMarkdownExtensions', [gfmTableToMarkdown({ tablePipeAlign: false }), gfmStrikethroughToMarkdown()])
    .use(rehypeParse, { fragment: true })
    .use(() => (tree: Root) => {
      const main = select('main', tree);
      if (main) tree.children = main.children;
      simplify(tree, page);
    })
    .use(rehypeRemark)
    .use(() => (tree: Markdown) => {
      // No blank lines between items of one paragraph each.
      visit(tree, 'list', (list) => {
        list.spread = list.children.some((item) => item.children.filter((child) => child.type !== 'list').length > 1);
        for (const item of list.children) item.spread = list.spread;
      });
    })
    .use(remarkStringify, { bullet: '-', rule: '-' })
    .process(html);
  return String(file).replace(/\u00a0/g, ' ').trim();
}
