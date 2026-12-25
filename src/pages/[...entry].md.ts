// The Markdown twins of the docs and the blog: /docs/teams.md for /docs/teams/.
import mdxServer from '@astrojs/mdx/server.js';
import type { APIRoute, GetStaticPaths } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getCollection, render, type CollectionEntry } from 'astro:content';
import { url } from '../data/nav';
import { htmlToMarkdown } from '../lib/markdown';

type Entry = CollectionEntry<'docs'>;
type Props = { entry: Entry } | { posts: Entry[] };

export const getStaticPaths = (async () => {
  const entries = await getCollection('docs', ({ data }) => !data.draft);
  const posts = entries
    .filter(({ id }) => id.startsWith('blog/'))
    .sort((a, b) => Number(b.data.date) - Number(a.data.date));
  return [
    ...entries.map((entry) => ({ params: { entry: entry.id }, props: { entry } })),
    { params: { entry: 'blog' }, props: { posts } },
  ];
}) satisfies GetStaticPaths;

const container = await AstroContainer.create({ renderers: [{ name: 'astro:jsx', ssr: mdxServer }] });
const respond = (parts: string[]) =>
  new Response(`${parts.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
const day = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const GET: APIRoute<Props> = async ({ props, site }) => {
  const address = (id: string) => new URL(url(`/${id}/`), site).href;

  if ('posts' in props) {
    const list = props.posts.map(({ id, data }) => `## [${data.title}](${address(id)})\n\n${day(data.date)}\n\n${data.excerpt}`);
    return respond(['# Blog', ...list]);
  }

  const { id, data } = props.entry;
  const { Content } = await render(props.entry);
  const html = await container.renderToString(Content, { request: new Request(address(id)) });
  return respond([
    `# ${data.title}`,
    `> ${data.description ?? data.excerpt}`,
    ...(data.date ? [`Published ${day(data.date)}`] : []),
    await htmlToMarkdown(html, address(id)),
  ]);
};
