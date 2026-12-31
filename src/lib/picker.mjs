// What the download page says and shows for a computer. scripts/download.js puts it on the page.
/** @typedef {{ os: string, arch: string | null, panel: string }} Found */

/** One line about the visitor's computer, short enough for one line on a phone. */
export const says = (/** @type {Found} */ { os, arch }) => {
  if (os === 'phone') return 'This looks like a phone or tablet.';
  if (arch === '32-bit') return 'There is no build for 32-bit systems.';
  if (os === 'mac') return arch ? `This looks like a Mac with ${arch === 'arm64' ? 'Apple silicon' : 'an Intel chip'}.` : 'This looks like a Mac. Chip not known.';
  if (os === 'linux') return arch ? `This looks like Linux on ${arch === 'arm64' ? 'arm64' : 'x86_64'}.` : 'This looks like Linux. Chip not known.';
  if (os === 'windows') return arch === 'arm64' ? 'This looks like Windows on Arm.' : 'This looks like Windows.';
  return 'We could not tell which system this is.';
};

/**
 * The same line once the visitor looks at another system than their own, so that it does not speak against the choice.
 * @param {Found} found
 */
export const saysElsewhere = (found) => (found.panel === 'mac' ? 'Your computer looks like a Mac.'
  : found.panel === 'linux' ? 'Your computer looks like it runs Linux.'
  : found.panel.startsWith('windows') ? 'Your computer looks like it runs Windows.'
  : says(found));

/** The links that choose a part of the page: the end of the address, the part, and its name. */
export const systems = [
  { id: 'mac', panel: 'mac', name: 'macOS' },
  { id: 'linux', panel: 'linux', name: 'Linux' },
  { id: 'windows', panel: 'windows', name: 'Windows' },
  { id: 'windows-arm', panel: 'windows-arm64', name: 'Windows on Arm' },
];

/**
 * What to show after a choice. The processor of this computer counts only for its own system: for another
 * one it is not known, and then no file is preferred.
 * @param {string} panel
 * @param {Found} found
 */
export const chosen = (panel, found) => ({ panel, chip: panel === found.os ? knownChip(found.arch) : '' });

/** 'arm64', 'x64', or '' when there is no one file to recommend. */
export const knownChip = (/** @type {string | null} */ arch) => (arch === 'arm64' || arch === 'x64' ? arch : '');
