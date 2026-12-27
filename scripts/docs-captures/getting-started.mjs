// Makes the pictures and the clip of /docs/getting-started/ from the released program, and the sample
// file that the page links:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/getting-started.mjs
//
// It goes through the steps of the page in the real app, in one workbook, once for each theme and width,
// and writes src/assets/docs/getting-started/, its part of src/assets/docs/manifest.json and
// public/samples/orders.csv. Needs ffmpeg on PATH (or FFMPEG) for the clip.
//
// There is one width for a wide page, that of its text column, and one for a phone, so text has one size
// in all pictures of a page. The heights end
// on a whole row: a row is 24 px, and the rest is what stands above and below the rows.
import { writeFileSync } from 'node:fs';
import { launchBrowser, openPage, start, version, wait, workspace } from './app.mjs';
import { record, saver } from './files.mjs';
import { regions, sample, totals } from './orders.mjs';

const { still, clip, finish } = saver({ page: 'docs/getting-started', script: 'scripts/docs-captures/getting-started.mjs', version });
writeFileSync(new URL('../../public/samples/orders.csv', import.meta.url), sample);

const sizes = {
  // The Get data window is narrower than the page behind it, so its page is wider than the others.
  wide: { suffix: '', width: 688, review: 720, table: 230 + 11 * 24, clip: { width: 688, height: 202 + 8 * 24 } },
  phone: { suffix: '-phone', width: 460, review: 492, table: 204 + 11 * 24, clip: { width: 460, height: 176 + 8 * 24 } },
};

async function capture(browser, theme, { suffix, width, review, table, clip: film }) {
  const save = (name, shows, buffer) => still(`${name}${suffix}-${theme}`, shows, buffer);
  const work = workspace();
  let app;
  try {
    app = await start(work);
    const page = await openPage(browser, theme, { viewport: { width, height: 900 } });
    page.setDefaultTimeout(15_000);
    const resize = async (w, height) => { await page.setViewportSize({ width: w, height }); await wait(500); };
    const press = async (...keys) => { for (const key of keys) { await page.keyboard.press(key); await wait(120); } };
    // A menu, then the items on the way: `menu('Format', /^Number/, /^Number: 1,234/)`. On a phone the menus are under Menu.
    const menu = async (name, ...items) => {
      if (suffix) await page.getByRole('button', { name: 'Menu', exact: true }).click();
      await (suffix ? page.getByRole('menuitem', { name, exact: true }) : page.getByRole('navigation', { name: 'Workbook menus' }).getByRole('button', { name, exact: true })).click();
      for (const item of items) await page.getByRole('menuitem', { name: item }).click();
      await wait(400);
    };

    // 1. The home screen, down to the tiles.
    await page.goto(app.url);
    await page.getByText('No workbooks yet').waitFor();
    await wait(500);
    const tile = await page.getByRole('button', { name: /^Sample: US flights/ }).boundingBox();
    await save('launch', 'The home screen after the first start', await page.screenshot({ clip: { x: 0, y: 0, width, height: Math.round(tile.y + tile.height + 24) } }));

    // 2. The file, dropped on the home screen with the events a browser sends, in the Get data window.
    await resize(review, 900);
    const dataTransfer = await page.evaluateHandle((text) => {
      const d = new DataTransfer();
      d.items.add(new File([text], 'orders.csv', { type: 'text/csv' }));
      return d;
    }, sample);
    for (const type of ['dragenter', 'dragover', 'drop']) await page.dispatchEvent('main', type, { dataTransfer });
    const dialog = page.getByRole('dialog', { name: 'Get data' });
    await dialog.getByRole('combobox', { name: 'Type of amount' }).waitFor();
    // The height at which the window ends just after a whole row.
    let best = { rest: Infinity };
    for (let height = 700; height <= 800; height += 4) {
      await page.setViewportSize({ width: review, height });
      const rest = await dialog.evaluate((d) => {
        const end = d.querySelector('.gd-pane').getBoundingClientRect().bottom;
        return Math.min(...[...d.querySelectorAll('tbody tr')].map((r) => end - r.getBoundingClientRect().bottom).filter((n) => n >= 0));
      });
      if (rest < best.rest) best = { rest, height };
    }
    await resize(review, best.height);
    // Inside the border of the window: the page draws its own.
    const box = await dialog.boundingBox();
    const left = Math.ceil(box.x) + 1, top = Math.ceil(box.y) + 1;
    await save('review', 'The Get data window with orders.csv: table name, column types and first rows', await page.screenshot({
      clip: { x: left, y: top, width: Math.floor(box.x + box.width) - 1 - left, height: Math.floor(box.y + box.height) - 1 - top },
    }));

    // 3. The table in the grid.
    await dialog.getByRole('button', { name: 'Add to workbook' }).click();
    await page.getByText('24,000 rows imported').waitFor();
    await page.getByRole('status').getByRole('button', { name: 'Close' }).click();
    // On a phone a little narrower, where the last column ends.
    await resize(suffix ? 446 : width, table);
    await save('table', 'The orders table open in the grid', await page.screenshot());

    // 4. The export formats: the Export list of the File menu. On a wide page, with the menu it belongs to and the
    // table behind, down to a whole row. On a phone the list opens over the menu, so the picture is the list alone.
    await resize(width, 700);
    await menu('File', /^Export/);
    const list = await page.getByRole('menu').last().boundingBox();
    const shows = 'The Export list of the File menu, with the table open';
    if (suffix) {
      const left = Math.ceil(list.x) + 1, top = Math.ceil(list.y) + 1;
      await save('export', shows, await page.screenshot({
        clip: { x: left, y: top, width: Math.floor(list.x + list.width) - 1 - left, height: Math.floor(list.y + list.height) - 1 - top },
      }));
    } else {
      const grid = await page.locator('.grid-host').boundingBox();
      const first = grid.y + 27; // the column letters are 27 px high
      const rows = Math.ceil((list.y + list.height + 8 - first) / 24);
      await save('export', shows, await page.screenshot({ clip: { x: 0, y: 0, width, height: first + rows * 24 + 1 } }));
    }
    await press('Escape', 'Escape');

    // 5. A sheet beside the table, with headings and number formats, before the clip starts.
    await resize(film.width, 700);
    await page.getByRole('button', { name: 'New sheet', exact: true }).click();
    await page.getByRole('menuitem', { name: /^New sheet/ }).click();
    await page.getByRole('grid', { name: /Sheet1/ }).waitFor();
    const grid = page.locator('.grid-host');
    await grid.focus();
    await page.keyboard.type('Region');
    await press('Tab');
    await page.keyboard.type('Total');
    // Enter after Tab goes to the column where the row of entries began.
    await press('Enter', 'ArrowRight', 'Shift+ArrowDown', 'Shift+ArrowDown', 'Shift+ArrowDown');
    await menu('Format', /^Number/, /^Number: 1,234\.56/);
    await grid.focus();
    await press('ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp');
    await page.getByRole('button', { name: 'More tools', exact: true }).click();
    await page.getByRole('button', { name: 'Alignment', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Align right' }).or(page.getByRole('menuitemradio', { name: 'Align right' })).click();
    await press('Escape');
    await grid.focus();
    await press('ArrowDown', 'ArrowLeft');
    const at = async (cell) => {
      const now = (await page.locator('.cell-ref').textContent()).trim();
      if (now !== cell) throw new Error(`The cursor is on ${now}, not on ${cell}`);
    };
    await at('A2');
    await page.mouse.move(film.width - 30, film.height - 60);
    await resize(film.width, film.height);

    // 6. The clip, with the keyboard only.
    const tape = await record(page, work.root);
    const type = async (text, delay) => { await page.keyboard.type(text, { delay }); await wait(150); };
    await wait(500);
    await type('North', 80);
    await press('Tab');
    await type('=SUMIFS(orders[amount], orders[region], A2)', 35);
    await wait(350);
    await press('Enter');
    await wait(600);
    for (const region of regions.slice(1)) { await type(region, 45); await press('Enter'); }
    await press('ArrowUp', 'ArrowRight', 'Shift+ArrowUp', 'Shift+ArrowUp', 'Shift+ArrowUp');
    await wait(200);
    await press('ControlOrMeta+d');
    await wait(400);
    await press('ArrowUp', 'ArrowDown');
    await wait(700);
    const index = await tape.stop();
    await at('B2');
    const last = await page.screenshot();
    await clip(`formula${suffix}-${theme}`, 'North and a SUMIFS formula typed in a sheet, then filled down for four regions', index, last);

    // Each result must equal the total of the generated rows.
    for (const region of regions) {
      await page.locator('[role=gridcell][aria-selected=true]', { hasText: totals[region] }).waitFor({ state: 'attached' });
      await press('ArrowDown');
    }
    await page.context().close();
  } finally {
    await app?.stop();
    work.remove();
  }
}

const browser = await launchBrowser();
try {
  for (const theme of ['light', 'dark']) for (const size of Object.values(sizes)) await capture(browser, theme, size);
} finally {
  await browser.close();
}
console.log(totals);
finish();
