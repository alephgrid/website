// Puts a release into src/data/releases.json and the two MCP registry files. Run it when the release is public.
//
//   node scripts/release-data.mjs --version 0.7.0 --date 2027-01-02 \
//     --sums SHA256SUMS --sizes sizes.txt --digest sha256:...
//
// SHA256SUMS is a file of the release. The other two:
//   sizes.txt   gh release view v0.7.0 -R alephgrid/alephgrid --json assets --jq '.assets[] | "\(.size) \(.name)"' > sizes.txt
//   the digest  docker buildx imagetools inspect ghcr.io/alephgrid/alephgrid:0.7.0 --format '{{.Manifest.Digest}}'
//
// It stops, and writes nothing, when a file, a sum, a size or the digest is missing. Only for a pre-release,
// such as 0.7.0-rc.1, may the digest be left out: a placeholder is written, and the build refuses it
// (src/integrations/release-guard.mjs). Files, sums and links are written; words on the pages are not.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { PLACEHOLDER } from '../src/integrations/release-guard.mjs';

const TARGETS = [
  { os: 'linux', arch: 'x64', platform: 'Linux x86_64', target: 'x86_64-unknown-linux-gnu.tar.gz' },
  { os: 'linux', arch: 'arm64', platform: 'Linux arm64', target: 'aarch64-unknown-linux-gnu.tar.gz' },
  { os: 'mac', arch: 'arm64', platform: 'macOS Apple silicon', target: 'aarch64-apple-darwin.tar.gz' },
  { os: 'mac', arch: 'x64', platform: 'macOS Intel', target: 'x86_64-apple-darwin.tar.gz' },
  { os: 'windows', arch: 'x64', platform: 'Windows x86_64', target: 'x86_64-pc-windows-msvc.zip' },
];
const REPO = 'https://github.com/alephgrid/alephgrid';

const stop = (/** @type {string} */ why) => {
  console.error(`release-data: ${why}. Nothing was written.`);
  process.exit(1);
};
const { values } = parseArgs({ options: { version: { type: 'string' }, date: { type: 'string' }, sums: { type: 'string' }, sizes: { type: 'string' }, digest: { type: 'string' } } });
const { version = '', date = '', sums, sizes } = values;
if (!/^\d+\.\d+\.\d+(-[a-z]+\.\d+)?$/.test(version)) stop('--version must look like 0.7.0');
const day = new Date(`${date}T00:00:00Z`);
if (!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(day.valueOf()) || day.toISOString().slice(0, 10) !== date) stop('--date must be a day, such as 2027-01-02');
if (!sums || !sizes) stop('--sums and --sizes must name files');
const early = version.includes('-');
const digest = values.digest ?? (early ? PLACEHOLDER : stop('--digest is missing'));
if (digest !== PLACEHOLDER && !/^sha256:[0-9a-f]{64}$/.test(digest)) stop('--digest must be sha256: and 64 hex digits');

/** The lines of a file, "<value> <name>", as name to value. */
const lines = (/** @type {string} */ path) => new Map(readFileSync(path, 'utf8').split('\n').filter((line) => line.trim()).map((line) => {
  const [value, name] = line.trim().split(/\s+\*?/);
  return [name, value];
}));
const sumOf = lines(sums), sizeOf = lines(sizes);
const base = `${REPO}/releases/download/v${version}`;
const artifacts = TARGETS.map(({ target, ...about }) => {
  const file = `alephgrid-${version}-${target}`, sha256 = sumOf.get(file) ?? '', size = Number(sizeOf.get(file));
  if (!/^[0-9a-f]{64}$/.test(sha256)) stop(`${sums} has no SHA-256 for ${file}`);
  if (!Number.isInteger(size) || size <= 0) stop(`${sizes} has no size for ${file}`);
  return { ...about, file, url: `${base}/${file}`, sha256, size };
});

const path = new URL('../src/data/releases.json', import.meta.url);
const data = JSON.parse(readFileSync(path, 'utf8'));
const channel = (/** @type {string} */ id) => data.channels.find((/** @type {{ id: string }} */ c) => c.id === id) ?? stop(`releases.json has no ${id}`);
const released = day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
Object.assign(data.current, { version, date, released, label: `v${version} · released ${released}` });
data.next = null;
Object.assign(channel('github-binaries'), { url: `${REPO}/releases/tag/v${version}`, checksums: `${base}/SHA256SUMS`, artifacts });
channel('pypi').url = `https://pypi.org/project/alephgrid/${version.replace(/-([a-z]+)\./, '$1')}/`;
Object.assign(channel('docker'), { image: `ghcr.io/alephgrid/alephgrid:${version}`, digest });

const registry = ['server.json', '../mcp.json'].map((name) => new URL(`../public/.well-known/mcp/${name}`, import.meta.url));
const entries = registry.map((file) => {
  const text = readFileSync(file, 'utf8');
  return text.replace(/^(  "version": ")[^"]*(")/m, `$1${version}$2`);
});
writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
registry.forEach((file, i) => writeFileSync(file, entries[i]));
console.log(`release-data: ${version}, ${artifacts.length} files${digest === PLACEHOLDER ? ', and a placeholder for the image digest' : ''}`);
