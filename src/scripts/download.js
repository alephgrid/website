// The download page. A small script in the page has already chosen the part for this computer (find() in
// lib/detect.mjs). This one says what was found and makes the row of systems work. Nothing is sent or kept.
import { chosen, says, saysElsewhere, systems } from '../lib/picker.mjs';

const page = document.querySelector('[data-download]');
page?.found?.then((found) => {
  const said = page.querySelector('[data-said]');
  const links = [...page.querySelectorAll('[data-pick]')];
  const mark = () => links.forEach((a) => {
    if (a.closest('.sys') && page.dataset.panel.startsWith(a.dataset.pick)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  const pick = ({ id, panel, name }, tell) => {
    page.dataset.chosen = '1';
    Object.assign(page.dataset, chosen(panel, found));
    mark();
    said.removeAttribute('role'); // the choice is announced below, not this line again
    said.textContent = panel === found.panel ? says(found) : saysElsewhere(found);
    if (!tell) return;
    history.replaceState(null, '', `#${id}`);
    document.getElementById('told').textContent = `Showing ${name}.`;
  };
  said.textContent = says(found); // once, so that a screen reader says it once
  mark();
  links.forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pick(systems.find((s) => s.id === a.hash.slice(1)), true);
    // A link inside a part that has just left hands the focus to the row of systems.
    if (!a.getClientRects().length) page.querySelector('.sys [aria-current]')?.focus();
  }));
  // The address can name a system: /download/#linux.
  const named = systems.find((s) => `#${s.id}` === location.hash);
  if (named) pick(named);
});
