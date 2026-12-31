// The download page. A small script in the page has already shown the part for this system, from what the
// browser says at once. This one asks for the processor, says what it found, and lets the visitor choose
// another. Nothing is sent and nothing is kept.
import { detect } from '../lib/detect.mjs';

const page = document.querySelector('[data-download]'), picker = page?.querySelector('select');
if (page && picker) {
  const said = page.querySelector('[data-said]');
  const show = ({ panel, arch }) => {
    page.dataset.panel = panel;
    // The file for this processor goes first. Not known: the order of the page, with the likelier one first.
    page.querySelectorAll('[data-files]').forEach((list) => {
      const rows = [...list.children].sort((a, b) => a.dataset.at - b.dataset.at);
      const first = rows.find((row) => row.dataset.arch === arch) ?? rows[0];
      const order = [first, ...rows.filter((row) => row !== first)];
      if (order.some((row, i) => list.children[i] !== row)) list.append(...order);
      rows.forEach((row) => row.querySelector('.btn').classList.toggle('solid', row === first));
    });
  };
  page.querySelectorAll('[data-files]').forEach((list) => [...list.children].forEach((row, i) => { row.dataset.at = i; }));

  const nameOf = (value) => [...picker.options].find((o) => o.value === value)?.textContent;
  const words = ({ os, arch }) => {
    if (os === 'phone') return 'This looks like a phone or tablet. Alephgrid runs on a computer.';
    if (arch === '32-bit') return 'This looks like a 32-bit system. There is no 32-bit build.';
    if (os === 'other') return 'We could not tell which system this is. Everything is listed below.';
    if (os === 'mac' && !arch) return 'This looks like a Mac. The browser does not say which chip it has.';
    if (os === 'linux' && !arch) return 'This looks like Linux. The browser does not say which processor it has.';
    if (os === 'windows' && arch !== 'arm64') return 'This looks like Windows.';
    return `This looks like ${nameOf(`${os}-${arch}`)}.`;
  };
  const found = (now) => {
    show(now);
    const likely = now.arch ?? { mac: 'arm64', linux: 'x64', windows: 'x64' }[now.os];
    picker.value = now.panel && now.os !== 'phone' ? `${now.os}-${likely}` : '';
    said.textContent = words(now); // once, so that a screen reader says it once
  };

  let chosen = false;
  picker.addEventListener('change', () => {
    chosen = true;
    const [os, arch] = picker.value.split('-');
    show({ panel: picker.value === 'windows-arm64' ? picker.value : os, arch });
    said.textContent = picker.value ? `Showing ${nameOf(picker.value)}.` : 'Showing every system.';
  });

  const data = navigator.userAgentData;
  // A browser may refuse, or never answer. Then what it said at first stands.
  const hints = data?.getHighEntropyValues
    ? Promise.race([
      data.getHighEntropyValues(['architecture', 'bitness', 'platform', 'wow64']).catch(() => undefined),
      new Promise((done) => setTimeout(done, 1000)),
    ])
    : Promise.resolve();
  hints.then((values) => { if (!chosen) found(detect(navigator, values)); });
}
