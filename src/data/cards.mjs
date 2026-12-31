// The share picture of each page that has its own. scripts/make-page-og.mjs draws them; the other pages use
// opengraph.png. Name no version here: the pictures are not made again for a release.
/** @type {Record<string, { file: string, headline: string[] }>} */
export const cards = {
  '/performance/': { file: 'og-performance.png', headline: ['Measured at up to', '1 billion rows'] },
  '/download/': { file: 'og-download.png', headline: ['Download the', 'open spreadsheet'] },
  '/releases/': { file: 'og-releases.png', headline: ['What changed in', 'each release'] },
};
