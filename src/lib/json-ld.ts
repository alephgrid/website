// Structured data of the home page. Facts the page already states, and nothing else. The blog plugin
// writes the structured data of the posts.
import releases from '../data/releases.json';
import { pages } from '../data/pages.mjs';
import { systemNames } from './downloads.mjs';
import { url, repo } from '../data/nav';

/** JSON that is safe inside a script element. */
export const toJsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

const at = (path: string, site: URL | undefined) => new URL(url(path), site).href;

const organization = (site: URL | undefined) => ({
  '@type': 'Organization',
  '@id': `${at('/', site)}#organization`,
  name: 'Alephgrid',
  url: at('/', site),
  logo: at('/app-icon-512.png', site),
  sameAs: [repo],
});

/** @param screenshot The address of the picture in the hero. */
export const homeJsonLd = (site: URL | undefined, screenshot: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organization(site),
    {
      '@type': 'WebSite',
      '@id': `${at('/', site)}#website`,
      name: 'Alephgrid',
      url: at('/', site),
      inLanguage: 'en-GB',
      publisher: { '@id': `${at('/', site)}#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${at('/', site)}#software`,
      name: 'Alephgrid',
      description: pages.index.description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: systemNames,
      softwareVersion: releases.current.version,
      softwareRequirements: 'macOS 11 or newer, Linux with glibc 2.31 or newer, or 64-bit Windows',
      dateModified: releases.current.date,
      releaseNotes: at('/releases/', site),
      screenshot: new URL(screenshot, site).href,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
      license: 'https://www.apache.org/licenses/LICENSE-2.0',
      url: at('/', site),
      downloadUrl: at('/download/', site),
      sameAs: [repo],
      publisher: { '@id': `${at('/', site)}#organization` },
    },
  ],
});
