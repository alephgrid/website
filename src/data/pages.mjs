// Titles and descriptions of the pages outside the docs collection. The pages, their Markdown twins
// and llms.txt all read them from here.
import releases from './releases.json' with { type: 'json' };

const v = releases.current.version;

export const pages = {
  index: {
    path: '/',
    title: 'Alephgrid: open-source spreadsheet for big tables and AI agents',
    description:
      'Open-source spreadsheet for big CSV and Parquet tables, with formulas, charts and MCP for AI agents. Runs on your own computer, in your browser.',
  },
  install: {
    path: '/install/',
    title: 'Install Alephgrid',
    description: `Install Alephgrid ${v} with npx, uvx, pipx, pip or Docker, download a checksummed binary for macOS, Linux or Windows, or build from source.`,
  },
  download: {
    path: '/download/',
    title: 'Download Alephgrid',
    description: `Download Alephgrid ${v}. The page finds your system and shows the right file, with its size and SHA-256 checksum, and the other ways to install.`,
  },
  releases: {
    path: '/releases/',
    title: 'Alephgrid releases',
    description: `What changed in Alephgrid ${v} and earlier, the known issues, what to check before you upgrade, and which ways to install are ready.`,
  },
  performance: {
    path: '/performance/',
    title: 'Alephgrid performance at 20 million, 100 million and 1 billion rows',
    description:
      'Measured times to import, sort, filter, edit and calculate at 20 million, 100 million and 1 billion rows, with the machines, the method and the limits.',
  },
  support: {
    path: '/support/',
    title: 'Support Alephgrid',
    description: 'Help the open-source spreadsheet Alephgrid: report a bug well, fix the docs, test, review designs or tell people. Every feature stays free.',
  },
  contribute: {
    path: '/contribute/',
    title: 'Contribute to Alephgrid',
    description: 'Code, docs, tests and design contributions to the open-source Alephgrid spreadsheet.',
  },
};
