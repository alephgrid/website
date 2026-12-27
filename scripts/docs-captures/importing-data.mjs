// Makes the pictures of /docs/importing-data/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/importing-data.mjs
//
// It goes through the steps of the page in the real app, in one session, once for each theme and width,
// and writes src/assets/docs/importing-data/ and its part of src/assets/docs/manifest.json. The file is
// public/samples/orders.csv, which getting-started.mjs writes. ONLY=light-wide makes one pass, for a look.
//
// Widths and row heights are those of getting-started.mjs, so text has one size in all pictures.
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser, openPage, start, version, wait, workspace } from './app.mjs';
import { saver } from './files.mjs';
import { sample } from './orders.mjs';

const { still, finish } = saver({ page: 'docs/importing-data', script: 'scripts/docs-captures/importing-data.mjs', version });
const NORTH = sample.split('\n').filter((line) => line.split(',')[1] === 'North').length.toLocaleString('en-US');

const sizes = {
  wide: { suffix: '', width: 688, review: 720 },
  phone: { suffix: '-phone', width: 460, review: 492 },
};

async function capture(browser, theme, { suffix, width, review }) {
  const save = (name, shows, buffer) => still(`${name}${suffix}-${theme}`, shows, buffer);
  const work = workspace();
  let app;
  try {
    app = await start(work);
    const page = await openPage(browser, theme, { viewport: { width: review, height: 900 } });
    page.setDefaultTimeout(20_000);
    const resize = async (w, height) => { await page.setViewportSize({ width: w, height }); await wait(500); };
    const press = async (...keys) => { for (const key of keys) { await page.keyboard.press(key); await wait(120); } };
    // A menu, then the items on the way. On a phone the menus are under Menu.
    const menu = async (name, ...items) => {
      if (suffix) await page.getByRole('button', { name: 'Menu', exact: true }).click();
      await (suffix ? page.getByRole('menuitem', { name, exact: true }) : page.getByRole('navigation', { name: 'Workbook menus' }).getByRole('button', { name, exact: true })).click();
      for (const item of items) await page.getByRole('menuitem', { name: item }).click();
      await wait(400);
    };
    // A file, dropped on the home screen with the events a browser sends.
    const drop = async (bytes, name) => {
      const dataTransfer = await page.evaluateHandle(([b, n]) => {
        const d = new DataTransfer();
        d.items.add(new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], n));
        return d;
      }, [Buffer.from(bytes).toString('base64'), name]);
      for (const type of ['dragenter', 'dragover', 'drop']) await page.dispatchEvent('main', type, { dataTransfer });
    };
    // Inside the border of a window: the page draws its own.
    const inside = async (locator) => {
      const box = await locator.boundingBox();
      const left = Math.ceil(box.x) + 1, top = Math.ceil(box.y) + 1;
      return page.screenshot({ clip: { x: left, y: top, width: Math.floor(box.x + box.width) - 1 - left, height: Math.floor(box.y + box.height) - 1 - top } });
    };

    // 1. orders.csv in the Get data window, with the type of amount changed.
    await page.goto(app.url);
    await page.getByText('No workbooks yet').waitFor();
    await drop(sample, 'orders.csv');
    const dialog = page.getByRole('dialog', { name: 'Get data' });
    const type = dialog.getByRole('combobox', { name: 'Type of amount' });
    await type.waitFor();
    await dialog.locator('tbody tr').first().getByText('252.00', { exact: true }).waitFor();
    await type.click();
    await page.getByRole('option', { name: 'Decimal, 2 places', exact: true }).click();
    await dialog.getByRole('combobox', { name: 'Type of amount' }).filter({ hasText: 'Decimal, 2 places' }).waitFor();
    await wait(400);
    await page.mouse.move(2, 2);
    // The height at which the window ends just after a whole row.
    let best = { rest: Infinity };
    for (let height = 600; height <= 700; height += 4) {
      await page.setViewportSize({ width: review, height });
      const rest = await dialog.evaluate((d) => {
        const end = d.querySelector('.gd-pane').getBoundingClientRect().bottom;
        return Math.min(...[...d.querySelectorAll('tbody tr')].map((r) => end - r.getBoundingClientRect().bottom).filter((n) => n >= 0));
      });
      if (rest < best.rest) best = { rest, height };
    }
    await resize(review, best.height);
    await save('types', 'The Get data window with orders.csv, after Decimal, 2 places was chosen for amount', await inside(dialog));

    // 2. The table, and a filter on it.
    const grid = page.locator('.grid-host');
    await dialog.getByRole('button', { name: 'Add to workbook' }).click();
    await page.getByText('24,000 rows imported').waitFor();
    await page.getByRole('status').getByRole('button', { name: 'Close' }).click();
    await resize(width, 700);
    await menu('Data', /^Filter…/);
    const filter = page.getByRole('dialog', { name: 'Filter rows' });
    await filter.getByRole('combobox', { name: 'Column' }).or(filter.getByRole('button', { name: 'Column' })).first().click();
    await page.getByRole('option', { name: 'region', exact: true }).click();
    await filter.getByRole('textbox').fill('North');
    await filter.getByRole('button', { name: 'Apply filter' }).click();
    await page.locator('footer').getByText(`${NORTH} of 24,000 rows`).waitFor();
    await wait(500);

    // 3. The Export list of the filtered table. On a wide page the whole window, so the count of rows at the
    // bottom is in the picture; it ends on a whole row. On a phone the list opens over the menu, so the
    // picture is the list alone.
    const list = page.getByRole('menu').last();
    const csv = page.getByRole('menuitem', { name: 'CSV (sorted and filtered rows)', exact: true });
    const shows = 'The Export list of the File menu, with the orders table filtered to the region North';
    await menu('File', /^Export/);
    await csv.waitFor();
    if (suffix) await save('export', shows, await inside(list));
    else {
      const box = await list.boundingBox();
      const first = (await grid.boundingBox()).y + 27; // the column letters are 27 px high
      const rows = Math.ceil((box.y + box.height - first) / 24) + 2;
      await press('Escape', 'Escape');
      await resize(width, first + rows * 24 + 32 + 1); // the bar at the bottom is 32 px high
      await menu('File', /^Export/);
      await csv.waitFor();
      await save('export', shows, await page.screenshot());
    }

    // 4. A sheet beside the table. Then the window of the Excel export, and the file itself.
    await press('Escape', 'Escape');
    await resize(width, 700);
    await page.getByRole('button', { name: 'New sheet', exact: true }).click();
    await page.getByRole('menuitem', { name: /^New sheet/ }).click();
    await page.getByRole('grid', { name: /Sheet1/ }).waitFor();
    // After Tab and Enter the cursor is one row down, in column A.
    const at = async (cell) => {
      const now = (await page.locator('.cell-ref').textContent()).trim();
      if (now !== cell) throw new Error(`The cursor is on ${now}, not on ${cell}`);
    };
    await grid.focus();
    await at('A1');
    for (const [row, [label, value]] of [['Region', 'Target'], ['North', '700000'], ['South', '650000'], ['Both', '=SUM(B2:B3)']].entries()) {
      await page.keyboard.type(label, { delay: 20 });
      await press('Tab');
      await page.keyboard.type(value, { delay: 20 });
      await wait(200);
      await press('Enter');
      await at(`A${row + 2}`);
    }
    await menu('File', /^Export/);
    await list.getByRole('menuitem', { name: /^Excel workbook/ }).click();
    const leftOut = page.getByRole('dialog', { name: /^Export Excel workbook/ });
    await leftOut.getByText('Left out', { exact: true }).waitFor();
    await wait(600);
    await page.mouse.move(2, 2);
    await save('left-out', 'The window of the Excel export: what the file leaves out, and the Include choice', await inside(leftOut));
    const [download] = await Promise.all([page.waitForEvent('download'), leftOut.getByRole('button', { name: 'Export', exact: true }).click()]);
    if (download.suggestedFilename() !== 'orders.xlsx') throw new Error(`The file is named ${download.suggestedFilename()}`);
    const file = join(work.root, 'orders.xlsx');
    await download.saveAs(file);

    // 5. That file, dropped on the home screen.
    await resize(review, 480);
    await page.goto(app.url);
    await page.getByRole('button', { name: /^Open a file/ }).waitFor();
    await drop(readFileSync(file), 'orders.xlsx');
    rmSync(file);
    await dialog.getByText('Everything in this file comes across.').waitFor();
    await dialog.getByText('2 sheets').waitFor();
    await page.evaluate(() => document.activeElement?.blur()); // the focus is on Choose another file
    await page.mouse.move(2, 2);
    await wait(400);
    await save('excel', 'The Get data window with orders.xlsx: its two sheets, and that everything comes across', await inside(dialog));

    // What the page says happens next: the table is a table again, and Sheet1 a sheet with its formula.
    await dialog.getByRole('button', { name: 'Add to workbook' }).click();
    const footer = page.locator('footer');
    await footer.getByText('Sheet1', { exact: true }).waitFor();
    await footer.getByText('orders', { exact: true }).click();
    await footer.getByText('24,000 rows').waitFor();
    await footer.getByText('Sheet1', { exact: true }).click();
    await page.getByRole('grid', { name: /Sheet1/ }).waitFor();
    await grid.focus();
    await press('ControlOrMeta+g');
    await page.keyboard.type('B4');
    await press('Enter');
    await wait(300);
    const formula = await page.getByRole('combobox', { name: 'Cell value or formula' }).inputValue();
    if (formula !== '=SUM(B2:B3)') throw new Error(`B4 holds ${formula} after the import`);
    console.log(`after the Excel import: ${(await page.getByRole('status').allInnerTexts()).join(' ').trim()}; B4 of Sheet1 holds ${formula}`);
    await page.context().close();
  } finally {
    await app?.stop();
    work.remove();
  }
}

const only = process.env.ONLY;
const browser = await launchBrowser();
try {
  for (const theme of ['light', 'dark']) for (const [name, size] of Object.entries(sizes)) if (!only || only === `${theme}-${name}`) await capture(browser, theme, size);
} finally {
  await browser.close();
}
if (!only) finish();
