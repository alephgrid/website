/**
 * The address of a page's Markdown twin: /docs/teams/ has /docs/teams.md, and the home page has /index.md.
 * @param {string} pathname
 * @param {string} [home] The address of the home page, when the site is served under a subpath.
 */
export const markdownPath = (pathname, home = '/') =>
  pathname === home ? `${home}index.md` : `${pathname.replace(/\/$/, '')}.md`;
