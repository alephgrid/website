// Makes the pictures of /docs/tools/subtotals-groups/. See tools.mjs.
import { capture } from './tools.mjs';

const orders = [['Region', 'Item', 'Amount'], ['East', 'Chair', '410'], ['East', 'Basket', '60'], ['North', 'Mug', '320'], ['North', 'Clock', '140'], ['South', 'Lamp', '85'], ['South', 'Mug', '95']];

await capture('subtotals-groups', async (t) => {
  const { page } = t;
  await t.book('Orders', { Orders: orders }, { width: 760, height: 760 });
  await t.style('A1:C1', { b: true }); await t.style('C1', { h: 'right' });
  await t.go('A1:C7');
  await t.menu('Data', 'Subtotals…');
  const subtotals = t.dialog('Subtotals');
  await t.saveDialog('subtotals', 'The Subtotals dialog', subtotals);
  await t.button('Add subtotals', subtotals);
  await t.wait(600); await t.closeMessages(); await t.go('A14'); await t.away();
  await t.save('subtotals-result', 'A subtotal under each region, a grand total, and the buttons that fold the groups', { x: 0, y: 146, width: 435, height: 24 * 12 + 1 });
  await page.getByRole('button', { name: /^Level 2/ }).click();
  await t.wait(400); await t.away();
  await t.save('folded', 'The same sheet with only the totals showing', { x: 0, y: 146, width: 435, height: 24 * 6 + 1 });

  await t.book('Quarter', { Oslo: [['Item', 'Jan', 'Feb'], ['Mug', '12', '15'], ['Lamp', '4', '6']], Bergen: [['Item', 'Jan', 'Feb'], ['Lamp', '3', '2'], ['Clock', '7', '9']], All: [] }, { width: 760, height: 760 });
  await page.getByRole('tab', { name: 'All' }).click(); await t.wait(400);
  await t.go('A1');
  await t.menu('Data', 'Consolidate…');
  const consolidate = t.dialog('Consolidate');
  await consolidate.getByRole('textbox', { name: 'Range' }).nth(0).fill('Oslo!A1:C3');
  await consolidate.getByRole('textbox', { name: 'Range' }).nth(1).fill('Bergen!A1:C3');
  await consolidate.getByRole('checkbox', { name: 'First row has column names' }).check();
  await consolidate.getByRole('checkbox', { name: 'First column has row names' }).check();
  await consolidate.getByRole('textbox', { name: /^Place result in/ }).fill('A1');
  await t.saveDialog('consolidate', 'The Consolidate dialog with a range on each of two sheets', consolidate);
  await t.button('Consolidate', consolidate);
  await t.wait(700); await t.closeMessages(); await t.go('A8'); await t.away();
  await t.save('consolidate-result', 'One row for each item, with the sums of both sheets', await t.grid('D6'));
});
