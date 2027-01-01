// What can be downloaded, read from releases.json. The download page, the install page and the structured
// data use this, so a system appears on all of them when its file is in the data, and not before.
import releases from '../data/releases.json' with { type: 'json' };

const repo = 'https://github.com/alephgrid/alephgrid';
const v = releases.current.version;
// One order on every page: that of the row of systems on the download page.
const place = (/** @type {{ os: string, arch: string }} */ a) => ['mac-arm64', 'mac-x64', 'linux-x64', 'linux-arm64', 'windows-x64'].indexOf(`${a.os}-${a.arch}`);
const channel = (/** @type {string} */ id) => releases.channels.find((c) => c.id === id && c.published);

export const binaries = channel('github-binaries');
export const docker = channel('docker');
export const npm = channel('npm');
export const pypi = channel('pypi');
export const homebrew = channel('homebrew');
/** The tap is updated by hand after a release. Until then the pages say which version it installs. */
export const homebrewBehind = Boolean(homebrew && homebrew.version !== v);
export const withHomebrew = `With Homebrew${homebrewBehind ? ` (${homebrew?.version})` : ''}`;
/** @type {{ os: string, arch: string, platform: string, file: string, url: string, sha256: string, size: number }[]} */
export const artifacts = [...(binaries?.artifacts ?? [])].sort((a, b) => place(a) - place(b));
export const filesFor = (/** @type {string} */ os) => artifacts.filter((a) => a.os === os);
export const hasWindows = filesFor('windows').length > 0;

/** "macOS, Linux, Windows", from the files that exist. */
export const systemNames = [['mac', 'macOS'], ['linux', 'Linux'], ['windows', 'Windows']].filter(([os]) => filesFor(os).length).map(([, name]) => name).join(', ');

/**
 * Which parts of the download page a Windows visitor sees. Without a Windows file, everybody on Windows gets Docker
 * and WSL. With one, only Arm computers do, because the file is not for them.
 * @param {{ os: string }[]} files
 */
export const windowsParts = (files) => (files.some((a) => a.os === 'windows')
  ? { native: 'windows', docker: 'windows-arm64' }
  : { native: '', docker: 'windows windows-arm64' });

/**
 * Where it runs, in one line.
 * @param {{ os: string }[]} files
 * @param {{ version: string, adds: string[] } | null | undefined} coming the next release
 */
export const runsOn = (files, coming) => (files.some((a) => a.os === 'windows')
  ? 'For macOS, Linux and Windows.'
  : `For macOS and Linux. On Windows today: Docker or WSL.${coming?.adds.includes('windows') ? ` A Windows program arrives with ${coming.version}.` : ''}`);

/** 42187842 is "42.2 MB". */
export const megabytes = (/** @type {number} */ bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

/** The words on the button of a file. */
export const buttonFor = (/** @type {{ os: string, arch: string }} */ { os, arch }) =>
  os === 'windows' ? 'Download the zip'
    : os === 'mac' ? `Download for ${arch === 'arm64' ? 'Apple silicon' : 'Intel'}`
    : `Download for ${arch === 'arm64' ? 'arm64' : 'x86_64'}`;

/**
 * Each on one line, so that they work in PowerShell and the Command Prompt as well. With 127.0.0.1 in front of the
 * port, only this computer can reach it. Without it, Docker opens the port to the whole network.
 */
export const dockerRun = `docker run -d --name alephgrid -p 127.0.0.1:7878:7878 -v alephgrid-data:/data ghcr.io/alephgrid/alephgrid:${v}`;
export const dockerLogs = 'docker logs alephgrid';
export const dockerLines = [dockerRun, dockerLogs];

/** Installs it on macOS and Linux. The script is src/install/install.sh. */
export const install = 'curl -fsSL https://alephgrid.dev/install.sh | sh';
/** Where the script puts it. This works also when that folder is not on the PATH, as on a new Mac. */
export const installed = '~/.local/bin/alephgrid';

/** How to start it after the PowerShell line. This is what tools/install.ps1 prints. */
export const windowsStart = 'alephgrid --data-dir "$HOME\\alephgrid-data"';

/** The line for PowerShell, from docs/OPERATIONS.md of the product. */
export const powershell = `& ([scriptblock]::Create((irm https://raw.githubusercontent.com/alephgrid/alephgrid/v${v}/tools/install.ps1))) -Version ${v}`;
/** The parts of a command, for a box that may break it: what begins with "-Version" stays on one line. */
export const unbroken = (line) => line.split(/(-Version \S+)/).filter(Boolean).map((text) => ({ text, whole: text.startsWith('-Version ') }));
export const powershellScript = `${repo}/blob/v${v}/tools/install.ps1`;
export const windowsGuide = `${repo}/blob/v${v}/docs/OPERATIONS.md#windows`;
