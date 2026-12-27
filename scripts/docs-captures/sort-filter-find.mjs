// Makes the pictures of /docs/tools/sort-filter-find/. See tools.mjs.
import { capture } from './tools.mjs';

const orders = [['Region', 'Item', 'Priority', 'Amount'], ['South', 'Lamp', 'Low', '85'], ['North', 'Mug', 'High', '320'], ['East', 'Chair', 'Medium', '410'], ['North', 'Clock', 'Low', '140'], ['South', 'Mug', 'High', '95'], ['East', 'Basket', 'Medium', '60']];

await capture('sort-filter-find', async (t) => {
  const { page } = t;
  await t.book('Orders', { Orders: orders }, { width: 760, height: 760 });
  await t.style('A1:D1', { b: true });
  await t.style('D1', { h: 'right' });

  // A list of one's own, then a sort by two levels.
  await t.go('C2');
  await t.menu('Data', 'Sort…');
  const sort = t.dialog('Sort');
  await sort.getByRole('combobox', { name: 'Order of level 1' }).click();
  await page.getByRole('option', { name: 'New list…' }).click();
  const list = t.dialog('New list');
  await list.getByRole('textbox').fill('High\nMedium\nLow');
  await t.saveDialog('list', 'The New list dialog with High, Medium and Low', list);
  await t.button('Save', list);
  await t.button('Add level', sort);
  await t.choose(sort, 'Column of level 2', 'Amount');
  await t.choose(sort, 'Order of level 2', /^Largest/);
  await t.saveDialog('sort', 'The Sort dialog with two levels: Priority by a list, then Amount', sort);
  await t.button('Sort', sort);
  await t.closeMessages();
  await t.go('A9'); await t.away(); await t.wait(300);
  if (await t.value('D2') !== '320' || await t.value('D7') !== '85') throw new Error('The rows are not in the order of the page.');
  await t.save('sorted', 'The rows sorted by priority, then by amount', await t.grid('D7'));

  // Filter by value and by color.
  await t.style('A4:D4', { fill: '#FBF3C4' });
  await t.go('A2');
  await t.menu('Data', 'Filter…');
  const filter = page.getByRole('dialog', { name: 'Filter Region' });
  await t.button('Light yellow', filter);
  await t.away();
  const menu = page.locator('.menu').last();
  await t.save('color', 'The filter of the column Region, with the menu of a color open', await t.around([filter, menu], 0));
  await t.press('Escape'); await t.press('Escape');

  // The advanced filter, its conditions and the result beside it.
  await t.book('Orders 2', { Orders: orders }, { width: 760, height: 860 });
  await t.style('A1:D1', { b: true });
  await t.style('D1', { h: 'right' });
  await t.fill([['Region', 'Amount'], ['North', '>100'], ['East', '']], 0, 'A10');
  await t.style('A10:B10', { b: true });
  await t.go('A1:D7');
  await t.menu('Data', 'Advanced filter…');
  const advanced = t.dialog('Advanced filter');
  await advanced.getByRole('textbox', { name: /^Conditions/ }).fill('A10:B12');
  await t.saveDialog('advanced', 'The Advanced filter dialog with a range and its conditions', advanced);
  await t.button('Filter', advanced);
  await t.closeMessages();
  await t.go('A14'); await t.away(); await t.wait(300);
  await t.save('advanced-result', 'Orders of the North above 100 and of the East, with the conditions under them', await t.grid('D10'));

  // Find and replace in a selection.
  await t.book('Orders 3', { Orders: orders }, { width: 500, height: 620 });
  await t.go('B2:B7');
  await t.press('ControlOrMeta+Shift+h');
  const bar = page.locator('.find-bar');
  await bar.getByLabel('Find', { exact: true }).fill('mug');
  await bar.getByRole('textbox', { name: 'Replace with' }).fill('Cup');
  await t.wait(600);
  await t.away();
  await t.save('find', 'The find bar with its replace row, in the selected cells', await t.inside(bar));
  await t.button('Close find', bar);

  // Go to special.
  await t.book('Orders 4', { Orders: [orders[0], ['South', 'Lamp', '', '85'], ['North', 'Mug', 'High', ''], ['East', '', 'Medium', '410']] }, { width: 820, height: 900 });
  await t.go('A1:D4');
  await t.menu('Edit', 'Go to special…');
  const special = t.panel('Go to special');
  await t.button('Find cells', special);
  await special.getByRole('textbox', { name: 'Write in all of them' }).fill('n/a');
  await t.away(); await t.wait(300);
  await t.save('special', 'Go to special found three blank cells', await t.panelTo(special, special.getByRole('button', { name: 'Write', exact: true })));
  await t.button('Write', special);
  await t.wait(300);
  if (await t.value('D3') !== 'n/a') throw new Error('Go to special did not write.');
});
