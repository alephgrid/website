// Makes the pictures of /docs/tools/pivot-tables/. See tools.mjs.
import { capture, ordersQuery } from './tools.mjs';

await capture('pivot-tables', async (t) => {
  const { page } = t;
  await t.book('Sales', {}, { width: 900, height: 960, tables: { orders: ordersQuery(24_000) } });
  await t.go('B2');
  await t.menu('Insert', 'Pivot table…');
  const make = t.dialog();
  await t.saveDialog('insert', 'The dialog that makes a pivot table of the Table orders', make);
  await t.button('Insert', make);
  const panel = page.locator('[data-panel="pivot"]');
  await panel.waitFor();
  for (const field of ['region', 'amount']) { await page.getByRole('checkbox', { name: `Use ${field}` }).check(); await t.wait(700); }
  const chip = page.locator('.pivot-field', { hasText: 'year' });
  await chip.click();
  await page.getByRole('menu', { name: 'year' }).getByText('Add to Columns').click();
  await t.wait(900);
  await page.locator('[data-place="values"] .pivot-chip').click();
  await t.wait(200);
  await t.save('value-menu', 'The settings of the field amount under Values', await t.inside(page.locator('.menu').last()));
  await t.press('Escape');
  await t.closeMessages(); await t.away();
  await t.save('panel', 'The Pivot table fields panel with region in Rows, year in Columns and amount in Values', await t.panelTo(panel, panel.getByText('Grand total column')));
  await t.button('Close Pivot table fields', panel);

  // The result, and a formula that reads one of its values.
  await t.fill([['North in 2026'], ['=GETPIVOTDATA("amount",A1,"region","North","year",2026)']], 1, 'F1');
  await t.go('A10'); await t.wait(500);
  if (!(await t.value('F2', 1)).startsWith('541')) throw new Error(`F2 is ${await t.value('F2', 1)}`);
  await t.away();
  await t.save('result', 'The pivot table: the amount for each region and year, with grand totals', await t.grid('D8'));
});
