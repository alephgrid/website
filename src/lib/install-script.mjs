// The installer at /install.sh, made from src/install/install.sh and the files in releases.json. A new release
// changes its version, address and checksums with everything else. It stops the build when the data is not fit to
// be written into a script that people run.
import { readFileSync } from 'node:fs';

const TEMPLATE = new URL('../install/install.sh', import.meta.url);
const TARGETS = ['aarch64-apple-darwin', 'x86_64-apple-darwin', 'x86_64-unknown-linux-gnu', 'aarch64-unknown-linux-gnu'];
const RELEASES = 'https://github.com/alephgrid/alephgrid/releases/download';

/**
 * @param {any} releases releases.json
 * @param {string} home the address of the site, with a slash at the end
 */
export function installScript(releases, home, template = readFileSync(TEMPLATE, 'utf8')) {
  const { version } = releases.current;
  const stop = (/** @type {string} */ why) => { throw new Error(`install.sh: ${why}`); };
  if (!/^\d+\.\d+\.\d+(-[a-z]+\.\d+)?$/.test(version)) stop(`${version} is not a version`);
  if (!/^https?:\/\/[\w.:/-]+\/$/.test(home)) stop(`${home} is not an address`);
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
  return template.replace(/@([A-Z_]+)@/g, (_, name) => values[name] ?? stop(`nothing to put in for @${name}@`));
}
