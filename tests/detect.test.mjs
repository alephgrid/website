import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detect } from '../src/lib/detect.mjs';

const chrome = (system, more = '') => `Mozilla/5.0 (${system}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 ${more}Safari/537.36`;
const firefox = (system) => `Mozilla/5.0 (${system}; rv:146.0) Gecko/20100101 Firefox/146.0`;
const safari = (system) => `Mozilla/5.0 (${system}) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15`;
const MAC = 'Macintosh; Intel Mac OS X 10_15_7', WIN = 'Windows NT 10.0; Win64; x64', LINUX = 'X11; Linux x86_64';
const data = (platform, mobile = false) => ({ platform, mobile });

// what it is, the navigator, the hints, then os, arch and panel
const cases = [
  ['Chromium, Mac, Apple silicon', { userAgent: chrome(MAC), userAgentData: data('macOS') }, { platform: 'macOS', architecture: 'arm', bitness: '64' }, 'mac', 'arm64', 'mac'],
  ['Chromium, Mac, Intel', { userAgent: chrome(MAC), userAgentData: data('macOS') }, { platform: 'macOS', architecture: 'x86', bitness: '64' }, 'mac', 'x64', 'mac'],
  ['Chromium, Mac, no hints yet', { userAgent: chrome(MAC), userAgentData: data('macOS') }, undefined, 'mac', null, 'mac'],
  ['Safari, Mac', { userAgent: safari(MAC), maxTouchPoints: 0 }, undefined, 'mac', null, 'mac'],
  ['Firefox, Mac', { userAgent: firefox('Macintosh; Intel Mac OS X 10.15') }, undefined, 'mac', null, 'mac'],
  ['Chromium, Windows, x64', { userAgent: chrome(WIN), userAgentData: data('Windows') }, { platform: 'Windows', architecture: 'x86', bitness: '64' }, 'windows', 'x64', 'windows'],
  ['Chromium, Windows, Arm', { userAgent: chrome(WIN), userAgentData: data('Windows') }, { platform: 'Windows', architecture: 'arm', bitness: '64' }, 'windows', 'arm64', 'windows-arm64'],
  ['Chromium, Windows, 32-bit', { userAgent: chrome('Windows NT 10.0'), userAgentData: data('Windows') }, { platform: 'Windows', architecture: 'x86', bitness: '32', wow64: false }, 'windows', '32-bit', ''],
  ['32-bit Chromium on 64-bit Windows', { userAgent: chrome('Windows NT 10.0; WOW64'), userAgentData: data('Windows') }, { platform: 'Windows', architecture: 'x86', bitness: '32', wow64: true }, 'windows', 'x64', 'windows'],
  ['Firefox, Windows', { userAgent: firefox(WIN) }, undefined, 'windows', null, 'windows'],
  ['Firefox, Windows, 32-bit', { userAgent: firefox('Windows NT 10.0') }, undefined, 'windows', '32-bit', ''],
  ['Windows with a touch screen', { userAgent: chrome(WIN), userAgentData: data('Windows'), maxTouchPoints: 10 }, undefined, 'windows', null, 'windows'],
  ['Chromium, Linux, x64', { userAgent: chrome(LINUX), userAgentData: data('Linux') }, { platform: 'Linux', architecture: 'x86', bitness: '64' }, 'linux', 'x64', 'linux'],
  ['Chromium, Linux, arm64, whose user agent says x86_64', { userAgent: chrome(LINUX), userAgentData: data('Linux') }, { platform: 'Linux', architecture: 'arm', bitness: '64' }, 'linux', 'arm64', 'linux'],
  ['Chromium, Linux, no answer', { userAgent: chrome(LINUX) }, undefined, 'linux', null, 'linux'],
  ['Chromium, Linux, empty answer', { userAgent: chrome(LINUX), userAgentData: data('Linux') }, { platform: 'Linux', architecture: '', bitness: '' }, 'linux', null, 'linux'],
  ['Firefox, Linux, x64', { userAgent: firefox(LINUX) }, undefined, 'linux', 'x64', 'linux'],
  ['Firefox, Linux, arm64', { userAgent: firefox('X11; Linux aarch64') }, undefined, 'linux', 'arm64', 'linux'],
  ['Firefox, Linux, 32-bit x86', { userAgent: firefox('X11; Linux i686') }, undefined, 'linux', '32-bit', ''],
  ['Firefox, Linux, 32-bit Arm', { userAgent: firefox('X11; Linux armv7l') }, undefined, 'linux', '32-bit', ''],
  ['Chromium, Android phone', { userAgent: chrome('Linux; Android 10; K', 'Mobile '), userAgentData: data('Android', true) }, { platform: 'Android', architecture: '', bitness: '' }, 'phone', null, 'phone'],
  ['Android tablet', { userAgent: chrome('Linux; Android 10; K'), userAgentData: data('Android') }, undefined, 'phone', null, 'phone'],
  ['iPhone', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 }, undefined, 'phone', null, 'phone'],
  ['iPad, which says it is a Mac', { userAgent: safari(MAC), maxTouchPoints: 5 }, undefined, 'phone', null, 'phone'],
  ['ChromeOS', { userAgent: chrome('X11; CrOS x86_64 14541.0.0'), userAgentData: data('Chrome OS') }, { platform: 'Chrome OS', architecture: 'x86', bitness: '64' }, 'other', null, ''],
  ['ChromeOS, user agent only', { userAgent: chrome('X11; CrOS x86_64 14541.0.0') }, undefined, 'other', null, ''],
  ['FreeBSD', { userAgent: firefox('X11; FreeBSD amd64') }, undefined, 'other', null, ''],
  ['a platform with no known name', { userAgent: chrome(LINUX), userAgentData: data('Unknown') }, undefined, 'linux', null, 'linux'],
  ['nothing at all', {}, undefined, 'other', null, ''],
];

for (const [name, nav, hints, os, arch, panel] of cases) {
  test(name, () => assert.deepEqual(detect(nav, hints), { os, arch, panel }));
}

test('the function works on its own, as the page prints it', () => {
  const alone = new Function(`return (${detect})`)();
  for (const [, nav, hints, os, arch, panel] of cases) assert.deepEqual(alone(nav, hints), { os, arch, panel });
});
