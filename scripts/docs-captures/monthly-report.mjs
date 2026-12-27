// Makes the pictures of /docs/guides/monthly-report/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/monthly-report.mjs
//
// The data is public/samples/sales.csv and sales-december.csv, made by sales.mjs.
import { captureGuide, tableHands } from './guide.mjs';
import { december, sales } from './sales.mjs';

await captureGuide('monthly-report', async (hands) => {
  const s = tableHands(hands);
  const { page, grid, phone, save, press, type, menu, quiet, clip, inside, resize, wait, toast, dialog } = s;
  const wide = 800, tall = 980;
  const saved = async () => { await wait(200); await page.locator('.status-text[data-state="saved"]').waitFor({ timeout: 60_000 }); };
  const go = async (cell) => {
    await saved();
    await grid.focus();
    await press('ControlOrMeta+g');
    const window = page.getByRole('dialog', { name: 'Go to' });
    await window.getByRole('combobox').fill(cell);
    await press('Enter');
    await window.waitFor({ state: 'detached' });
    await wait(200);
  };
  const put = async (cell, ...values) => { await go(cell); for (const value of values) { await type(value, 3); await press('Enter'); await saved(); } };
  const format = async (cells, code) => {
    await go(cells);
    await press('ControlOrMeta+1');
    const window = page.getByRole('dialog', { name: /Format cells/ });
    await window.getByText('Custom', { exact: true }).click();
    await window.getByRole('textbox').last().fill(code);
    await window.getByRole('button', { name: 'Apply' }).click();
    await saved();
  };
  const button = async (cells, title) => { await go(cells); await page.locator(`button[title="${title}"]`).first().click(); await saved(); };
  const open = async (name, content) => {
    await menu('Data', /^Get data/);
    await dialog.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content) });
    await dialog.getByRole('button', { name: 'Add to workbook' }).click();
    await toast('added').waitFor();
    await quiet();
  };
  // The first four columns on a phone, the whole window otherwise.
  const sheet = async (rows = 18, columns = 463) => (phone ? clip(0, Math.round((await grid.boundingBox()).y), columns, 26 + rows * 24) : page.screenshot());

  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: /^Blank workbook/ }).click();
  await grid.waitFor();
  await wait(800);
  await resize(1100, 700);
  await open('sales.csv', sales);

  // 2. The numbers.
  await page.getByRole('tab', { name: 'Sheet1' }).dblclick();
  const rename = page.getByRole('dialog', { name: 'Rename sheet' });
  await rename.getByRole('textbox').fill('Report');
  await rename.getByRole('button', { name: 'Rename' }).click();
  await wait(500);
  await put('A1', 'Monthly sales report', 'Month');
  await put('B2', '2026-11-01');
  await put('A4', 'Region', 'North', 'South', 'East', 'West', 'Total');
  await put('B4', 'Amount', '=SUMIFS(sales[amount], sales[region], $A5, sales[date], ">="&$B$2, sales[date], "<"&EDATE($B$2, 1))');
  await put('C4', 'Month before', '=SUMIFS(sales[amount], sales[region], $A5, sales[date], ">="&EDATE($B$2, -1), sales[date], "<"&$B$2)');
  await put('D4', 'Change', '=B5/C5-1');
  await go('B5:D8');
  await press('ControlOrMeta+d');
  await put('B9', '=SUM(B5:B8)');
  await put('C9', '=SUM(C5:C8)');
  await go('D8:D9');
  await press('ControlOrMeta+d');
  await put('A11', 'Last six months', 'Month', '=EDATE($B$2, -5)', '=EDATE($B$2, -4)', '=EDATE($B$2, -3)', '=EDATE($B$2, -2)', '=EDATE($B$2, -1)', '=$B$2');
  await put('B12', 'Amount', '=SUMIFS(sales[amount], sales[date], ">="&A13, sales[date], "<"&EDATE(A13, 1))');
  await go('B13:B18');
  await press('ControlOrMeta+d');
  await format('B2', 'mmm yyyy');
  await format('A13:A18', 'mmm yyyy');
  for (const cells of ['B5:C9', 'B13:B18']) for (const title of ['Thousands separator', 'Fewer decimals', 'Fewer decimals']) await button(cells, title);
  await button('D5:D9', 'Percent');
  for (const cells of ['A1', 'A4:D4', 'A9:D9', 'A12:B12']) { await go(cells); await press('ControlOrMeta+b'); }
  await go('B5');
  await resize(wide, 640);
  await quiet();
  await save('numbers', 'The numbers of November, with the formula of the first one', await sheet());

  // 3. The chart.
  await resize(1100, 700);
  await go('A12:B18');
  await page.locator('button[title="Chart the selected cells"]').click();
  await page.locator('.sheet-chart').first().waitFor();
  await wait(1000);
  await resize(wide, tall);
  const chart = page.locator('.sheet-chart').first();
  const box = await chart.boundingBox();
  const cell = await grid.boundingBox();
  await page.mouse.move(box.x + 200, box.y + 14);
  await page.mouse.down();
  await page.mouse.move(cell.x + 46 + 208, cell.y + 26 + 19 * 24 - 32, { steps: 12 });
  await page.mouse.up();
  await saved();
  await press('Escape');
  await go('A1');
  await quiet();
  await save('chart', 'The report of November with a line chart of six months', await (phone ? inside(chart) : page.screenshot()));

  // 4. Print.
  await resize(wide, 640);
  await menu('File', /^Print…/);
  await page.getByText('1 page at 100%').first().waitFor();
  await wait(800);
  await quiet();
  await save('print', 'The print view: the report on one page', phone ? await clip(0, 0, 460, 560) : await page.screenshot());
  await page.getByRole('button', { name: 'Cancel' }).click();

  // 5. A version.
  await menu('File', /^Save a version/);
  const version = page.getByRole('dialog', { name: 'Save a version' });
  await version.getByRole('textbox').first().fill('November report');
  await page.mouse.move(2, 2);
  await wait(300);
  await save('version', 'The window Save a version', await inside(version));
  await version.getByRole('button', { name: 'Save version' }).click();
  await toast('Version “November report” saved.').waitFor();
  await quiet();

  // 6. The rows of December, under the others.
  await resize(1100, 700);
  await open('sales-december.csv', december);
  await go('A2');
  await press('Shift+ControlOrMeta+ArrowRight', 'Shift+ControlOrMeta+ArrowDown');
  await press('ControlOrMeta+c');
  await toast('Copied 3,595 cells.').waitFor();
  await quiet();
  await page.getByRole('tab', { name: 'sales', exact: true }).click();
  await wait(500);
  await go('A2');
  await press('ControlOrMeta+ArrowDown', 'ArrowDown');
  await press('ControlOrMeta+v');
  const from = Date.now();
  await toast('Pasted 3,595 cells.').waitFor();
  await saved();
  console.log('paste', Date.now() - from);
  await press('Escape');
  await resize(wide, 560);
  await go('A5247');
  await quiet();
  await save('paste', 'The first rows of December under the last ones of November', await (phone ? (async () => { const top = Math.round((await grid.boundingBox()).y); return clip(0, top, 463, 560 - top); })() : page.screenshot()));
  await page.getByText('5,957 rows').first().waitFor({ state: phone ? 'attached' : 'visible' });

  // 7. The month.
  await resize(1100, 700);
  await page.getByRole('tab', { name: 'Report' }).click();
  await put('B2', '2026-12-01');
  await go('A1');
  await wait(1500);
  await resize(wide, tall);
  await quiet();
  await save('result', 'The same report, for December', await sheet());
});
