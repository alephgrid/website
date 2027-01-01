// Stops a build whose release data is not final, so that a pre-release or a placeholder is never deployed.
// To build such data on your own computer: ALLOW_PRERELEASE_DATA=1 npm run build. Never set that where the
// site is deployed.
import { readFileSync } from 'node:fs';

export const PLACEHOLDER = 'sha256:PLACEHOLDER-FILLED-BY-scripts/release-data.mjs';

/**
 * What is not final in the data. An empty list is good.
 * @param {any} releases releases.json
 * @param {string[]} registry the version in each MCP registry file
 */
export function problems(releases, registry) {
  const { version } = releases.current;
  const found = [];
  if (!/^\d+\.\d+\.\d+$/.test(version)) found.push(`version ${version} is a pre-release`);
  for (const c of releases.channels.filter((/** @type {any} */ c) => c.published)) {
    if (c.id === 'docker' && !/^sha256:[0-9a-f]{64}$/.test(c.digest)) found.push('the image digest is a placeholder');
    if (c.image && !c.image.endsWith(`:${version}`)) found.push(`the image is not ${version}`);
    for (const a of c.artifacts ?? []) {
      if (!/^[0-9a-f]{64}$/.test(a.sha256)) found.push(`${a.file} has no SHA-256`);
      if (!(Number.isInteger(a.size) && a.size > 0)) found.push(`${a.file} has no size`);
      if (!a.url.endsWith(`/v${version}/${a.file}`) || !a.file.startsWith(`alephgrid-${version}-`)) found.push(`${a.file} is not a file of ${version}`);
    }
  }
  for (const other of registry) if (other !== version) found.push(`an MCP registry file says ${other}, not ${version}`);
  return found;
}

/** @returns {import('astro').AstroIntegration} */
export default function releaseGuard() {
  return {
    name: 'release-guard',
    hooks: {
      'astro:config:setup': ({ command, logger }) => {
        if (command !== 'build') return;
        const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
        const found = problems(read('../data/releases.json'), ['mcp/server.json', 'mcp.json'].map((name) => read(`../../public/.well-known/${name}`).version));
        if (!found.length) return;
        const what = `the release data is not final: ${found.join('; ')}`;
        if (process.env.ALLOW_PRERELEASE_DATA !== '1') throw new Error(`release-guard: ${what}. Run scripts/release-data.mjs with the final files. This build must not be published.`);
        logger.warn(`${what}. Allowed by ALLOW_PRERELEASE_DATA. Do not publish this build.`);
      },
    },
  };
}
