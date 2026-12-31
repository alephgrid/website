/**
 * A box that scrolls sideways fades at its right edge until the end is reached, and can be focused and
 * scrolled with the keyboard. Once everything fits again it is an ordinary box: no empty tab stop is left.
 * Only what this function set is taken away.
 * @param {any} e
 */
export function edge(e) {
  e.classList.toggle('cut', e.scrollLeft + e.clientWidth < e.scrollWidth - 1);
  const wide = e.scrollWidth > e.clientWidth + 1;
  if (wide && !e.hasAttribute('tabindex')) {
    e.dataset.edge = '';
    e.setAttribute('tabindex', '0');
    e.setAttribute('role', 'group');
    const row = e.previousElementSibling?.textContent.trim();
    e.setAttribute('aria-label', e.dataset.name ? `${e.dataset.name}, scrolls sideways` : row ? `${row}, command` : 'Command');
  } else if (!wide && 'edge' in e.dataset) {
    delete e.dataset.edge;
    for (const name of ['tabindex', 'role', 'aria-label']) e.removeAttribute(name);
  }
}
