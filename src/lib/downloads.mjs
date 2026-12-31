// What can be downloaded, read from releases.json. The download page, the install page and the structured
// data use this, so a system appears on all of them when its file is in the data, and not before.
import releases from '../data/releases.json' with { type: 'json' };

const repo = 'https://github.com/alephgrid/alephgrid';
const v = releases.current.version;
const channel = (/** @type {string} */ id) => releases.channels.find((c) => c.id === id && c.published);

export const binaries = channel('github-binaries');
export const docker = channel('docker');
export const npm = channel('npm');
export const pypi = channel('pypi');
/** Undefined until releases.json says that it is published. */
export const homebrew = channel('homebrew');
/** @type {{ os: string, arch: string, platform: string, file: string, url: string, sha256: string, size: number }[]} */
export const artifacts = binaries?.artifacts ?? [];
export const filesFor = (/** @type {string} */ os) => artifacts.filter((a) => a.os === os);
export const hasWindows = filesFor('windows').length > 0;

/** "macOS, Linux, Windows", from the files that exist. */
export const systemNames = [['mac', 'macOS'], ['linux', 'Linux'], ['windows', 'Windows']].filter(([os]) => filesFor(os).length).map(([, name]) => name).join(', ');

/** 42187842 is "42.2 MB". */
export const megabytes = (/** @type {number} */ bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

/** The words on the button of a file. */
export const buttonFor = (/** @type {{ os: string, arch: string }} */ { os, arch }) =>
  os === 'windows' ? 'Download the zip'
    : os === 'mac' ? `Download for ${arch === 'arm64' ? 'Apple silicon' : 'Intel'}`
    : `Download for ${arch === 'arm64' ? 'arm64' : 'x86_64'}`;

/** With 127.0.0.1 in front of the port, only this computer can reach it. Without it, Docker opens the port to the whole network. */
export const dockerLines = ['$ docker run -d --name alephgrid \\', '    -p 127.0.0.1:7878:7878 \\', '    -v alephgrid-data:/data \\', `    ghcr.io/alephgrid/alephgrid:${v}`, '$ docker logs alephgrid | grep setup'];

/** The line for PowerShell, from docs/OPERATIONS.md of the product. */
export const powershell = `& ([scriptblock]::Create((irm https://raw.githubusercontent.com/alephgrid/alephgrid/v${v}/tools/install.ps1))) -Version ${v}`;
export const windowsGuide = `${repo}/blob/v${v}/docs/OPERATIONS.md#windows`;
