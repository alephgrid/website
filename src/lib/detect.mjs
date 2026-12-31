/**
 * Which computer is this? Works from what the browser says about itself, and asks no server.
 * The download page prints this function into its HTML, so it must not use anything outside its own body.
 *
 * os: 'mac', 'windows', 'linux', 'phone' or 'other'.
 * arch: 'arm64', 'x64', '32-bit', or null when the browser does not say. Not said by: every browser on a
 *   Mac without hints ("Intel Mac OS X" is there on Apple silicon too), every browser on Windows without
 *   hints (Arm computers say "Win64; x64"), and Chromium on Linux without hints (it always says x86_64).
 * panel: the part of the page to show, or '' to show all of it.
 *
 * @param {{ userAgent?: string, maxTouchPoints?: number, userAgentData?: { platform?: string, mobile?: boolean } }} nav
 * @param {{ platform?: string, architecture?: string, bitness?: string, wow64?: boolean }} [hints] from getHighEntropyValues
 * @returns {{ os: string, arch: string | null, panel: string }}
 */
export function detect(nav, hints) {
  const ua = nav.userAgent || '';
  const said = (hints && hints.platform) || (nav.userAgentData && nav.userAgentData.platform) || '';
  const named = /^(macOS|Windows|Linux|Android|iOS|Chrome OS|Chromium OS)$/.test(said) ? said : '';
  // An iPad says that it is a Mac, but no Mac has a touch screen.
  const phone = (nav.userAgentData && nav.userAgentData.mobile) || /^(Android|iOS)$/.test(named)
    || /Android|iPhone|iPad|iPod|Mobile/.test(ua) || (/Macintosh/.test(ua) && Number(nav.maxTouchPoints) > 1);
  const os = phone ? 'phone'
    : named === 'macOS' || (!named && /Macintosh/.test(ua)) ? 'mac'
    : named === 'Windows' || (!named && /Windows NT/.test(ua)) ? 'windows'
    : named === 'Linux' || (!named && /Linux/.test(ua)) ? 'linux'
    : 'other';
  let arch = null;
  const chip = (hints && hints.architecture) || '';
  if (os === 'phone' || os === 'other') arch = null;
  else if (/^(arm|x86)$/.test(chip)) {
    arch = hints.bitness === '32' && !hints.wow64 ? '32-bit' : chip === 'arm' ? 'arm64' : 'x64';
  } else if (os === 'windows') {
    arch = /ARM64|aarch64/i.test(ua) ? 'arm64' : /Win64|WOW64|x64/i.test(ua) ? null : '32-bit';
  } else if (os === 'linux') {
    if (/aarch64|arm64/i.test(ua)) arch = 'arm64';
    else if (/x86_64|amd64/i.test(ua)) arch = /Chrome\//.test(ua) ? null : 'x64';
    else if (/armv\d|i[3-6]86/i.test(ua)) arch = '32-bit';
  }
  const panel = os === 'other' || arch === '32-bit' ? '' : os === 'windows' && arch === 'arm64' ? 'windows-arm64' : os;
  return { os, arch, panel };
}
