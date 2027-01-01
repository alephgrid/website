// Writes dist/install.sh after the build, and the header that lets a browser show it as text.
// Listed after markdown-twins, which writes _headers.
import { appendFile, writeFile } from 'node:fs/promises';
import releases from '../data/releases.json' with { type: 'json' };
import { installScript } from '../lib/install-script.mjs';

/**
 * @param {{ site: string, base: string }} options
 * @returns {import('astro').AstroIntegration}
 */
export default function installer({ site, base }) {
  const home = base.replace(/\/?$/, '/');
  return {
    name: 'install-script',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        await writeFile(new URL('install.sh', dir), installScript(releases, new URL(home, site).href));
        await appendFile(new URL('_headers', dir), `\n${home}install.sh\n  Content-Type: text/plain; charset=utf-8\n  X-Content-Type-Options: nosniff\n`);
        logger.info(`install.sh for ${releases.current.version}`);
      },
    },
  };
}
