// Makes the pictures of /docs/table-formulas/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/table-formulas.mjs
//
// The data is public/samples/orders.csv.
import { capturePage } from './session.mjs';
import { sample } from './orders.mjs';

await capturePage('table-formulas', async (s) => {
  const { page, phone, save, field, go, type, press, quiet, fit, expect, wait } = s;
  await s.orders(sample);

  // 1. A formula typed beside the table becomes a column for every row.
  await fit(phone ? 14 : 12);
  await go('E2');
  await type('=D2*0.2');
  await press('Enter');
  await page.getByRole('status').getByRole('button', { name: 'Rename' }).waitFor();
  await wait(800);
  await go('E2');
  expect('the formula of E2', await field.inputValue(), '=[@amount]*0.2');
  await page.mouse.move(2, 2);
  await wait(300);
  await save('column', 'A formula typed in E2, beside the orders table, now fills a new column', await page.screenshot());
  await quiet();

  // 2. Cells beside the table that add it up.
  for (const [row, region] of ['North', 'South', 'East', 'West'].entries()) {
    await go(`G${row + 2}`);
    await type(region);
    await press('Tab');
    await type(`=SUMIFS(orders[amount],orders[region],G${row + 2})`);
    await press('Escape'); // closes the suggestions, if there are any
    if (!(await field.inputValue()).startsWith('=SUMIFS')) await type(`=SUMIFS(orders[amount],orders[region],G${row + 2})`);
    await press('Enter');
    await wait(500);
  }
  await go('H2');
  await quiet();
  expect('the formula of H2', await field.inputValue(), '=SUMIFS(orders[amount],orders[region],G2)');
  await save('cells', 'Four cells beside the table, each with the sum of one region', await page.screenshot());
});
