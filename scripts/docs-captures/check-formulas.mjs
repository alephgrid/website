// Makes the pictures of /docs/tools/check-formulas/. See tools.mjs.
import { capture } from './tools.mjs';

const rows = [['Item', 'Qty', 'Price', 'Total'], ['Mug', '3', '8.5', '=ROUND(B2*C2,2)'], ['Lamp', '1', '38.5', '=ROUND(B3*C3,2)'], ['Chair', '2', '89', '=ROUND(B4*1.1*C4,2)'], ['Clock', '4', '24.75', '=ROUND(B5*C5,2)'], ['Basket', '5', '15.2', '=ROUND(B6*C6,2)'], ['Sum', '', '', '=SUM(D2:D5)']];

await capture('check-formulas', async (t) => {
  const { page } = t;
  await t.book('Orders', { Orders: rows }, { width: 900, height: 700 });
  await t.style('A1:D1', { b: true }); await t.style('B1:D1', { h: 'right' });
  await t.go('A10');
  await t.menu('View', 'Show formulas');
  await t.wait(500); await t.away();
  await t.save('show-formulas', 'Cells show their formulas instead of values', await t.grid('E8'));
  await t.menu('View', 'Show formulas');

  const panel = async (item, name, cell) => { await t.go(cell); await t.menu('Formulas', item); const p = t.panel(name); await p.waitFor(); await t.wait(500); await t.closeMessages(); await t.away(); return p; };
  let p = await panel('Trace cells', 'Trace cells', 'D2');
  await t.save('trace', 'The Trace cells panel for D2: the cells it reads and the cell that reads it', await t.panelTo(p, p.getByRole('listitem').last()));
  await t.button('Close Trace cells', p);

  p = await panel('Evaluate formula', 'Evaluate formula', 'D2');
  await t.button('Next', p); await t.button('Next', p); await t.wait(300); await t.away();
  await t.save('evaluate', 'Evaluate formula at step 3 of 4, with every step in a list', await t.panelTo(p, p.getByRole('button', { name: 'Evaluate the active cell' })));
  await t.button('Close Evaluate formula', p);

  p = await panel('Watch cells', 'Watch cells', 'D7');
  await t.button('Watch the selected cells', p); await t.wait(400);
  await t.go('B2'); await t.type('6'); await t.press('Enter'); await t.wait(900); await t.away();
  await t.save('watch', 'The Watch cells panel says that D7 changed', await t.panelTo(p, p.getByRole('paragraph').last()));
  await t.button('Close Watch cells', p);

  p = await panel('Possible mistakes', 'Possible mistakes', 'A9');
  await t.save('mistakes-panel', 'The list of possible mistakes in the sheet', await t.panelTo(p, p.getByRole('paragraph').last()));
  await t.button('Close Possible mistakes', p);
  await t.go('D7'); await t.wait(500);
  await page.getByRole('button', { name: /^D7: / }).click(); await t.wait(300);
  await t.save('mistake-card', 'The card of D7: the sum leaves out a number next to its range, with the formula that would take it in', { x: 0, y: 146, width: 690, height: 24 * 17 });
  await t.save('mistake-card-phone', 'The same card, for a phone', { x: 259, y: 146, width: 431, height: 24 * 17 });

  await t.menu('Formulas', 'Calculation options…');
  await t.saveDialog('calculation-options', 'The Calculation options dialog', t.dialog('Calculation options'));
});
