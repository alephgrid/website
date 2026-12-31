// Titles and descriptions of the pages outside the docs collection. The pages, their Markdown twins
// and llms.txt all read them from here.
import releases from './releases.json' with { type: 'json' };

const v = releases.current.version;

export const pages = {
  index: {
    path: '/',
    title: 'Alephgrid: the spreadsheet that opens 20 million rows',
    description:
      'Alephgrid is an open-source spreadsheet that runs on your own computer. It has cells, formulas and charts, opens 100 million rows on a 16 GB machine, and is tested to 1 billion rows on a server. Install it with npx, uvx or Docker. Apache-2.0.',
  },
  install: {
    path: '/install/',
    title: 'Install Alephgrid',
    description: `Install Alephgrid ${v} with npx, uvx, pipx, pip or Docker, download a checksummed binary for macOS, Linux or Windows, or build from source.`,
  },
  download: {
    path: '/download/',
    title: 'Download Alephgrid',
    description: `Download Alephgrid ${v} for your computer. The page finds your system and shows the right file, with its size and SHA-256 checksum, and every other way to get it.`,
  },
  releases: {
    path: '/releases/',
    title: 'Alephgrid releases',
    description: 'Release notes, versioning policy and channel readiness for Alephgrid.',
  },
  performance: {
    path: '/performance/',
    title: 'Alephgrid performance at 20 million, 100 million and 1 billion rows',
    description:
      'Measured times for import, paging, sorting, filtering, editing, formulas and agents at 20 million and 100 million rows on a 16 GB machine and at 1 billion rows on a 128 GB server, with the method and the limits.',
  },
  support: {
    path: '/support/',
    title: 'Support Alephgrid',
    description: 'How to help keep Alephgrid maintained.',
  },
  contribute: {
    path: '/contribute/',
    title: 'Contribute to Alephgrid',
    description: 'Code, docs, tests and design contributions to the open-source Alephgrid spreadsheet.',
  },
};
