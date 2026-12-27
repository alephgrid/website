// Makes the pictures of /docs/tools/tables/. See tools.mjs.
import { capture, ordersQuery } from './tools.mjs';

await capture('tables', async (t) => {
  const { page } = t;
  await t.book('Shop', { Orders: [['region', 'item', 'qty', 'amount'], ['North', 'Mug', '3', '25.5'], ['South', 'Lamp', '1', '38.5'], ['North', 'Chair', '2', '178'], ['East', 'Clock', '4', '99'], ['South', 'Basket', '5', '76']] }, { width: 760, height: 520 });
  await t.go('A1:D6');
  await t.menu('Format', 'Format as table…');
  const make = t.dialog('Format as table');
  await t.saveDialog('format-as-table', 'The Format as table dialog, with four looks', make);
  await t.button('Create table', make);
  await t.wait(700);
  await t.closeMessages();
  await t.go('B2');
  await page.setViewportSize({ width: 760, height: 640 });
  const name = page.getByRole('button', { name: 'Table Orders' });
  await name.click();
  await t.away(); await t.wait(200);
  const menu = page.locator('.menu').last();
  await t.save('menu', 'The menu of the Table Orders, open under its name in the toolbar', await t.around([page.getByRole('group', { name: 'Table Orders' }), menu], 5));
  await t.item('Total row');
  await t.wait(500);
  await page.getByRole('button', { name: 'Choose a total for qty' }).click();
  await page.locator('.menu').last().getByText('Average', { exact: true }).click();
  await t.wait(500);
  await t.go('B7'); await t.away();
  await page.setViewportSize({ width: 460, height: 430 }); await t.wait(500);
  const totals = page.getByRole('toolbar', { name: 'Totals of the table' });
  await t.save('total-row', 'A Table with a total row at the foot: the average of qty and the sum of amount', await t.around([page.locator('.grid-host'), totals], 0));

  // A slicer on a larger Table.
  await t.book('Slicer', {}, { width: 560, height: 460, tables: { orders: ordersQuery(24_000) } });
  await t.go('B2');
  await t.menu('Insert', 'Slicer…');
  const slicerDialog = t.dialog();
  await t.choose(slicerDialog, 'Column', 'region');
  await t.button('Insert slicer', slicerDialog);
  await t.closeMessages();
  const slicer = page.getByRole('region', { name: 'Slicer: region of orders' });
  await slicer.getByRole('button', { name: /^North/ }).click();
  await t.wait(900);
  await t.away();
  await t.save('slicer', 'A slicer for region beside the Table orders. Only the rows of North show', await t.around([page.locator('.grid-host'), page.getByRole('contentinfo')], 0));
});
