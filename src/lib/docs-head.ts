// Adds a link to the Markdown twin to the head of docs and blog pages.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { markdownPath } from './markdown-path.mjs';

const home = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const onRequest = defineRouteMiddleware(({ locals, url: { pathname }, site }) => {
  const { entry, head } = locals.starlightRoute;
  const post = entry.id.startsWith('blog/') && 'date' in entry.data && entry.data.date; // the author page has no date, and no twin
  if (!post && !entry.id.startsWith('docs/') && pathname !== `${home}blog/`) return;
  head.push({
    tag: 'link',
    attrs: { rel: 'alternate', type: 'text/markdown', href: new URL(markdownPath(pathname, home), site).href },
    content: '',
  });
});
