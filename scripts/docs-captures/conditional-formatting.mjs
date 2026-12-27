// Makes the pictures of /docs/tools/conditional-formatting/. See tools.mjs.
import { capture } from './tools.mjs';

const stock = [['Item', 'Stock', 'Sold', 'Change'], ['Mug', '4', '320', '12'], ['Lamp', '38', '85', '-6'], ['Chair', '0', '210', '4'], ['Clock', '17', '140', '-11'], ['Basket', '9', '265', '8']];

await capture('conditional-formatting', async (t) => {
  const { page } = t;
  await t.book('Shop', { Stock: stock }, { width: 760, height: 860 });
  await t.style('A1:D1', { b: true });
  await t.style('B1:D1', { h: 'right' });
  await t.go('B2:B6');
  await t.menu('Format', 'Conditional formatting…');
  const panel = t.panel('Conditional formatting');
  await t.choose(panel, 'Condition', 'Less than');
  await panel.getByRole('textbox', { name: 'Value' }).fill('10');
  await panel.getByRole('button', { name: /^Fill/ }).click();
  await t.button('Light red', page.getByRole('dialog', { name: 'Fill' }));
  await t.away();
  await t.save('condition', 'The Conditional formatting panel with a rule for numbers below 10', await t.panelTo(panel, panel.getByRole('button', { name: 'Add rule' })));
  await t.button('Add rule', panel);
  await t.go('C2:C6');
  await t.button('Add another rule', panel);
  await t.choose(panel, 'Format by', 'A color scale');
  await t.away(); await t.wait(200);
  await t.save('scale', 'The settings of a color scale', await t.panelTo(panel, panel.getByRole('button', { name: 'Add rule' })));
  await t.button('Add rule', panel);
  await t.go('D2:D6');
  await t.button('Add another rule', panel);
  await t.choose(panel, 'Format by', 'Data bars');
  await t.button('Add rule', panel);
  await t.closeMessages();
  const rules = panel.getByRole('heading', { name: 'Rules on this sheet' });
  await rules.scrollIntoViewIfNeeded();
  const p = await panel.boundingBox(), h = await rules.boundingBox(), last = await panel.getByRole('listitem').last().boundingBox();
  await t.away();
  await t.save('rules', 'The list of rules on the sheet', { x: Math.ceil(p.x) + 1, y: h.y - 14, width: Math.floor(p.width) - 2, height: last.y + last.height + 16 - h.y + 14 });
  await t.button('Close Conditional formatting', panel);
  await t.go('A8');
  await t.save('result', 'Low stock in red, a color scale on Sold and data bars on Change', await t.grid('D7'));

  // A Table: a formula over the row.
  await t.book('Orders', { Orders: [['item', 'amount', 'limit'], ['Mug', '320', '300'], ['Lamp', '85', '150'], ['Chair', '410', '400'], ['Clock', '140', '200']] }, { width: 760, height: 860 });
  await t.go('A1:C5');
  await t.menu('Format', 'Format as table…');
  await t.button('Create table', t.dialog('Format as table'));
  await t.wait(800);
  await t.closeMessages();
  await t.go('B2');
  await t.menu('Format', 'Conditional formatting…');
  await t.choose(panel, 'Condition', 'Where a formula is true');
  await panel.getByRole('textbox').first().fill('=[@amount]>[@limit]');
  await panel.getByRole('button', { name: /^Fill/ }).click();
  await t.button('Light yellow', page.getByRole('dialog', { name: 'Fill' }));
  await t.away();
  await t.save('table-rule', 'A rule with a formula for the amount column of a Table', await t.panelTo(panel, panel.getByRole('button', { name: 'Add rule' })));
  await t.button('Add rule', panel);
  await t.button('Close Conditional formatting', panel);
  await t.closeMessages(); await t.go('A2'); await t.wait(500);
  await t.save('table', 'Amounts above the limit of their row have a yellow fill', await t.grid('C6', { wider: -33, taller: 6 }));
});
