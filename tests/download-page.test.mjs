// The download page: what it finds, says and shows for each kind of computer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detect, find } from '../src/lib/detect.mjs';
import { artifacts, dockerLines, hasWindows, powershell, runsOn, unbroken, windowsParts } from '../src/lib/downloads.mjs';
import { edge } from '../src/lib/edge.mjs';
import { chosen, says, saysElsewhere } from '../src/lib/picker.mjs';

const ua = (system, browser = 'Chrome/143.0.0.0 Safari/537.36') => `Mozilla/5.0 (${system}) ${browser}`;
const MAC = 'Macintosh; Intel Mac OS X 10_15_7', LINUX = 'X11; Linux x86_64', WIN = 'Windows NT 10.0; Win64; x64';
const hinted = (system, platform, hints) => ({ userAgent: ua(system), userAgentData: { platform, getHighEntropyValues: async () => { if (!hints) throw new Error('refused'); return { platform, bitness: '64', ...hints }; } } });

// name, navigator, then the part, the chip and the words in the end
const states = [
  ['Mac, chip known: Apple silicon', hinted(MAC, 'macOS', { architecture: 'arm' }), 'mac', 'arm64', 'This looks like a Mac with Apple silicon.'],
  ['Mac, chip known: Intel', hinted(MAC, 'macOS', { architecture: 'x86' }), 'mac', 'x64', 'This looks like a Mac with an Intel chip.'],
  ['Mac, chip unknown', { userAgent: ua(MAC, 'Version/26.1 Safari/605.1.15') }, 'mac', '', 'This looks like a Mac. Chip not known.'],
  ['Mac, the browser refuses', hinted(MAC, 'macOS'), 'mac', '', 'This looks like a Mac. Chip not known.'],
  ['Linux, processor known', hinted(LINUX, 'Linux', { architecture: 'x86' }), 'linux', 'x64', 'This looks like Linux on x86_64.'],
  ['Linux, processor unknown', { userAgent: ua(LINUX) }, 'linux', '', 'This looks like Linux. Chip not known.'],
  ['Phone', { userAgent: ua('iPhone; CPU iPhone OS 18_7 like Mac OS X', 'Mobile/15E148') }, 'phone', '', 'This looks like a phone or tablet.'],
  ['Windows', hinted(WIN, 'Windows', { architecture: 'x86' }), 'windows', 'x64', 'This looks like Windows.'],
  ['Windows on Arm', hinted(WIN, 'Windows', { architecture: 'arm' }), 'windows-arm64', 'arm64', 'This looks like Windows on Arm.'],
  ['32-bit Linux', { userAgent: ua('X11; Linux i686') }, '', '', 'There is no build for 32-bit systems.'],
  ['another system', { userAgent: ua('X11; FreeBSD amd64') }, '', '', 'We could not tell which system this is.'],
];
// The page prints find() into its HTML, so it runs here on its own as well.
const alone = new Function(`return (${find})`)();

for (const [name, nav, panel, chip, words] of states) {
  test(name, async () => {
    const page = { dataset: {} };
    const last = alone(page, nav, detect);
    assert.equal(page.dataset.chip, nav.userAgentData ? 'wait' : chip, 'before the answer');
    const found = await last;
    assert.deepEqual(page.dataset, { panel, chip });
    assert.equal(says(found), words);
    assert.ok(words.length <= 42, 'fits on one line of a phone');
  });
}

test('a choice made before the browser answers stays', async () => {
  const page = { dataset: {} };
  const last = find(page, hinted(MAC, 'macOS', { architecture: 'arm' }), detect);
  Object.assign(page.dataset, { chosen: '1', panel: 'linux', chip: '' });
  await last;
  assert.equal(page.dataset.panel, 'linux');
});

test('a processor counts only for its own system', () => {
  const found = { os: 'mac', arch: 'arm64', panel: 'mac' };
  assert.deepEqual(chosen('mac', found), { panel: 'mac', chip: 'arm64' });
  assert.deepEqual(chosen('linux', found), { panel: 'linux', chip: '' });
  assert.equal(chosen('mac', { os: 'mac', arch: null, panel: 'mac' }).chip, '');
});

test('after another choice, the line about the computer does not speak against it', () => {
  assert.equal(saysElsewhere(detect({ userAgent: ua(MAC, 'Safari/605') })), 'Your computer looks like a Mac.');
  assert.equal(saysElsewhere(detect({ userAgent: ua(LINUX) })), 'Your computer looks like it runs Linux.');
  assert.equal(saysElsewhere(detect({ userAgent: ua(WIN) })), 'Your computer looks like it runs Windows.');
  assert.equal(saysElsewhere(detect({})), 'We could not tell which system this is.');
});

test('Windows with and without a Windows file', () => {
  const without = [{ os: 'mac' }, { os: 'linux' }], coming = { version: '9.9.9', adds: ['windows'] };
  assert.deepEqual(windowsParts(without), { native: '', docker: 'windows windows-arm64' });
  assert.deepEqual(windowsParts([...without, { os: 'windows' }]), { native: 'windows', docker: 'windows-arm64' });
  assert.equal(runsOn(without, coming), 'For macOS and Linux. On Windows today: Docker or WSL. A Windows program arrives with 9.9.9.');
  assert.equal(runsOn(without, null), 'For macOS and Linux. On Windows today: Docker or WSL.');
  assert.equal(runsOn([{ os: 'windows' }], null), 'For macOS, Linux and Windows.');
  assert.equal(hasWindows, artifacts.some((a) => a.os === 'windows'));
});

test('the likelier file of each system comes first', () => {
  assert.deepEqual(artifacts.filter((a) => a.os !== 'windows').map((a) => `${a.os}-${a.arch}`), ['mac-arm64', 'mac-x64', 'linux-x64', 'linux-arm64']);
});

test('the Docker commands work in every shell: one line each, no pipe', () => {
  for (const line of dockerLines) assert.doesNotMatch(line, /[\\|\n]|^\$/);
});

test('a box can be focused only while it scrolls', () => {
  const at = {}, box = {
    scrollLeft: 0, clientWidth: 100, scrollWidth: 300, dataset: {}, classList: { toggle() {} }, previousElementSibling: { textContent: 'Check it' },
    hasAttribute: (n) => n in at, setAttribute: (n, v) => { at[n] = v; }, removeAttribute: (n) => { delete at[n]; },
  };
  edge(box);
  assert.deepEqual(at, { tabindex: '0', role: 'group', 'aria-label': 'Check it, command' });
  box.scrollLeft = 200;
  edge(box);
  assert.equal(at.tabindex, '0', 'at the end it still scrolls back');
  box.clientWidth = 300; box.scrollLeft = 0;
  edge(box);
  assert.deepEqual(at, {});
  at.tabindex = '0'; // set by the page, not by the script
  edge(box);
  assert.equal(at.tabindex, '0');
});

test('the PowerShell line keeps its version on one line, and is copied as it is', () => {
  const parts = unbroken(powershell);
  assert.equal(parts.map((p) => p.text).join(''), powershell);
  assert.match(powershell, /^[\x20-\x7e]+$/, 'no special spaces or hyphens');
  assert.deepEqual(parts.filter((p) => p.whole).map((p) => p.text), [powershell.slice(powershell.lastIndexOf('-Version'))]);
});
