// Makes the pictures of /docs/spreadsheets/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/spreadsheets.mjs
//
// The data is the built-in Sales pipeline template and public/samples/orders.csv, both made up.
import { capturePage } from './session.mjs';
import { sample } from './orders.mjs';

await capturePage('spreadsheets', async (s) => {
  const { page, width, phone, save, press, go, menu, quiet, inside, fit, resize, wait } = s;

  // 1. A template: formulas, dropdowns, color rules and a chart on one sheet.
  await s.template('Sales pipeline');
  await fit(24);
  await go('B6');
  await quiet();
  await save('template', 'The Sales pipeline template: a list of deals, totals by stage and a chart', await page.screenshot());

  // 2. Format cells on the values of the deals. One width: the window is small already.
  if (!phone) {
    await go('C4:C9');
    await press('ControlOrMeta+1');
    const format = page.getByRole('dialog', { name: /Format cells/ });
    await format.waitFor();
    await wait(400);
    await page.mouse.move(2, 2);
    await save('format-cells', 'The Format cells window on its Number tab, for C4:C9', await inside(format));
    await press('Escape');
  }

  // 3. The print view. On a phone the left part of it: the pages.
  await resize(800, 640);
  await menu('File', /^Print…/);
  await page.getByText('2 pages at 100%').waitFor();
  await wait(1200);
  await page.mouse.move(2, 2);
  await save('print', 'The print view of the Sales pipeline sheet, with the page setup beside it', phone ? await s.clip(0, 0, 460, 440) : await page.screenshot());
  await press('Escape');
  await wait(400);

  // 4. A pivot table on a sheet, from the orders. On a phone the panel alone.
  await resize(width, 700);
  await s.orders(sample);
  await go('A2');
  await menu('Insert', /^Pivot table/);
  await page.getByRole('dialog').getByRole('button', { name: /^(Create|Insert)/ }).click();
  await page.getByText('Pivot table fields').waitFor();
  await page.getByRole('checkbox', { name: /region/ }).check();
  await page.getByRole('checkbox', { name: /amount/ }).check();
  await wait(1500);
  await quiet();
  if (phone) await resize(width, 660);
  if (phone) await save('pivot', 'The Pivot table fields panel: region in Rows and Sum of amount in Values', await inside(page.locator('aside.right-panel')));
  else await save('pivot', 'A pivot table with the sum of amount for each region, and its fields panel', await page.screenshot());
  await go('B6');
  s.expect('grand total', await s.field.inputValue(), '2849719.15');
});
