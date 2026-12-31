// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightBlog from 'starlight-blog';
import starlightLlmsTxt from 'starlight-llms-txt';
import { sidebar } from './src/data/sidebar.mjs';
import { llmsDescription, llmsDetails } from './src/lib/llms.mjs';
import { categories, root as functionsRoot, functions, isReviewed, slugOf } from './src/lib/function-catalog.mjs';
import markdownTwins from './src/integrations/markdown-twins.mjs';
import installer from './src/integrations/install-script.mjs';
import docsIndex from './src/integrations/docs-index.mjs';
import releaseGuard from './src/integrations/release-guard.mjs';
import plainLlmsHeader from './src/integrations/plain-llms-header.mjs';

// Cloudflare Workers static hosting: the site serves at the root of
// https://alephgrid.dev (SITE_URL overrides for previews; SITE_BASE exists
// only for hosts that serve under a subpath, e.g. GitHub Pages project sites).
const site = process.env.SITE_URL || 'https://alephgrid.dev';
const base = process.env.SITE_BASE || '/';

/** @param {'dark' | 'light'} type */
const codeTheme = (type, bg, ink, soft, quiet, accent) => ({
  name: `alephgrid-${type}`,
  type,
  colors: { 'editor.background': bg, 'editor.foreground': ink },
  tokenColors: [
    { settings: { foreground: ink } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: quiet } },
    { scope: ['string', 'punctuation.definition.string'], settings: { foreground: accent } },
    { scope: ['string.unquoted'], settings: { foreground: ink } },
    { scope: ['punctuation', 'keyword.operator', 'meta.brace'], settings: { foreground: soft } },
    { scope: ['constant', 'variable.parameter', 'support.type.property-name'], settings: { foreground: soft } },
    { scope: ['keyword', 'storage', 'entity.name'], settings: { foreground: ink } },
  ],
});

export default defineConfig({
  site,
  base,
  // Astro 7 defaults to 'jsx' whitespace rules, which drop line breaks between
  // inline elements in the .astro pages ("the <a>releases page</a>" becomes
  // "thereleases page"). Keep the pre-7 HTML compression.
  compressHTML: true,
  integrations: [
    releaseGuard(), // first: no build with data that is not final
    markdownTwins({ site, base }),
    installer({ site, base }), // after the twins: it adds to _headers
    docsIndex({ site }), // after the twins: it reads them
    plainLlmsHeader(),
    starlight({
      title: 'Alephgrid',
      description:
        'An open-source spreadsheet for data that doesn’t fit in a spreadsheet. Big tables stream from DuckDB instead of loading into memory; sheets use Excel formulas; SQL when you want it. Workbooks stay on your computer or server. An AI assistant or agent that you connect sends what it reads to its model provider.',
      logo: {
        light: './src/assets/alephgrid-horizontal-primary.svg',
        dark: './src/assets/alephgrid-horizontal-inverse.svg',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      locales: { root: { label: 'English', lang: 'en-GB' } }, // dates as on the other pages: 9 November 2026
      disable404Route: true, // src/pages/404.astro
      customCss: ['./src/styles/custom.css'],
      components: {
        PageFrame: './src/components/docs/PageFrame.astro',
        Header: './src/components/docs/Header.astro',
        ThemeProvider: './src/components/docs/ThemeProvider.astro',
        MobileMenuFooter: './src/components/docs/MobileMenuFooter.astro',
        MobileMenuToggle: './src/components/docs/MobileMenuToggle.astro',
        TableOfContents: './src/components/docs/TableOfContents.astro',
        PageTitle: './src/components/docs/PageTitle.astro',
      },
      // Code boxes match the marketing pages: one panel tone, hairlines, and a black and white
      // syntax theme whose only colour is the accent on strings.
      expressiveCode: {
        // Long lines wrap on small screens. Copy still copies the line as written.
        defaultProps: { wrap: true, preserveIndent: true },
        themes: [codeTheme('dark', '#0d0e0f', '#f4f5f5', '#a8aeb5', '#8b929a', '#34c38f'), codeTheme('light', '#f7f8f8', '#0b0d0e', '#454c53', '#5f666d', '#0a7a53')],
        styleOverrides: {
          borderRadius: 'var(--r-lg)',
          borderColor: 'var(--line-2)',
          codeBackground: 'var(--raise)',
          codeFontSize: '0.8125rem',
          codeLineHeight: '1.7',
          codePaddingBlock: '1rem',
          codePaddingInline: '1rem',
          frames: {
            frameBoxShadowCssValue: 'none',
            editorBackground: 'var(--raise)',
            editorTabBarBackground: 'var(--raise)',
            editorActiveTabBackground: 'var(--raise)',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorTabBarBorderBottomColor: 'var(--line)',
            terminalBackground: 'var(--raise)',
            terminalTitlebarBackground: 'var(--raise)',
            terminalTitlebarBorderBottomColor: 'var(--line)',
            inlineButtonBorder: 'var(--line-2)',
          },
        },
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/alephgrid/alephgrid' },
      ],
      editLink: {
        baseUrl: 'https://github.com/alephgrid/website/edit/main/',
      },
      lastUpdated: true,
      plugins: [
        starlightLlmsTxt({
          projectName: 'Alephgrid',
          // Both come from releases.json, the pages and the sidebar, so they cannot go stale.
          description: llmsDescription,
          details: llmsDetails({ site, base }),
          // The function reference goes last in llms-full.txt. llms-small.txt has its index and the page of
          // each category, without the pages of single functions.
          demote: [functionsRoot, ...categories.map(({ slug }) => `${functionsRoot}/${slug}`), `${functionsRoot}/*`],
          exclude: functions.filter(isReviewed).map(({ name }) => `${functionsRoot}/${slugOf(name)}`),
          customSelectors: { all: ['.only-light'] }, // one picture of each pair is enough
          optionalLinks: [
            {
              label: 'GitHub repository',
              url: 'https://github.com/alephgrid/alephgrid',
              description: 'Source code, issues and full in-repo documentation',
            },
            {
              label: 'MCP server manifest',
              url: 'https://alephgrid.dev/.well-known/mcp/server.json',
              description:
                'MCP Registry server.json describing agent access to self-hosted Alephgrid workbooks',
            },
          ],
        }),
        starlightBlog({
          title: 'Blog',
          navigation: 'none', // the shared header links the blog
          authors: {
            alephgrid: {
              name: 'The Alephgrid maintainers',
              url: 'https://github.com/alephgrid/alephgrid',
            },
          },
        }),
      ],
      sidebar,
      routeMiddleware: './src/lib/docs-head.ts',
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}${base === '/' ? '' : base}/opengraph.png` } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#000000' } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      ],
    }),
  ],
});
