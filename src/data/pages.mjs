// Titles and descriptions of the pages outside the docs collection. The pages, their Markdown twins
// and llms.txt all read them from here.
import releases from './releases.json' with { type: 'json' };

const v = releases.current.version;

export const pages = {
  index: {
    path: '/',
    title: 'Alephgrid: the spreadsheet that opens 20 million rows',
    description:
      'Alephgrid is an open-source spreadsheet that runs on your own computer. It has cells, formulas and charts, and opens tables of tens of millions of rows. Install it with npx, uvx or Docker. Apache-2.0.',
  },
  install: {
    path: '/install/',
    title: 'Install Alephgrid',
    description: `Install Alephgrid ${v} with npx, uvx, pipx, pip or Docker, download a checksummed binary for macOS or Linux, or build from source.`,
  },
  releases: {
    path: '/releases/',
    title: 'Alephgrid releases',
    description: 'Release notes, versioning policy and channel readiness for Alephgrid.',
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
