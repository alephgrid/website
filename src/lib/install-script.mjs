// The installer at /install.sh, made from src/install/install.sh and the files in releases.json. A new release
// changes its version, address and checksums with everything else. It stops the build when the data is not fit to
// be written into a script that people run, and when the version is a pre-release. To look at one on your own
// computer: ALLOW_PRERELEASE_DATA=1, as for the build.
import { readFileSync } from 'node:fs';

const TEMPLATE = new URL('../install/install.sh', import.meta.url);
const TARGETS = ['aarch64-apple-darwin', 'x86_64-apple-darwin', 'x86_64-unknown-linux-gnu', 'aarch64-unknown-linux-gnu'];
const RELEASES = 'https://github.com/alephgrid/alephgrid/releases/download';

/**
 * @param {any} releases releases.json
 * @param {string} home the address of the site, with a slash at the end
 */
export function installScript(releases, home, prerelease = process.env.ALLOW_PRERELEASE_DATA === '1') {
  const { version } = releases.current;
  const stop = (/** @type {string} */ why) => { throw new Error(`install.sh: ${why}`); };
  if (!/^\d+\.\d+\.\d+(-[a-z]+\.\d+)?$/.test(version)) stop(`${version} is not a version`);
  if (version.includes('-') && !prerelease) stop(`${version} is a pre-release. It must not be served to everybody`);
  if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(home) || !/^https?:\/\/[\w.:/-]+\/$/.test(home)) stop(`${home} is not an address`);
  const files = releases.channels.find((/** @type {any} */ c) => c.id === 'github-binaries' && c.published)?.artifacts ?? [];
  const sums = TARGETS.map((target) => {
    const file = `alephgrid-${version}-${target}.tar.gz`;
    const found = files.find((/** @type {any} */ a) => a.file === file) ?? stop(`releases.json has no ${file}`);
    if (!/^[0-9a-f]{64}$/.test(found.sha256)) stop(`${file} has no SHA-256`);
    if (found.url !== `${RELEASES}/v${version}/${file}`) stop(`${file} has another address: ${found.url}`);
    return `    ${file}) echo ${found.sha256} ;;`;
  });
  /** @type {Record<string, string>} */
  const values = { VERSION: version, SITE: home, BASE_URL: `${RELEASES}/v${version}`, SUMS: sums.join('\n') };
  return readFileSync(TEMPLATE, 'utf8').replace(/@([A-Z_]+)@/g, (_, name) => values[name] ?? stop(`nothing to put in for @${name}@`));
}
