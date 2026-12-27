// Makes the pictures of /docs/tools/protect/. See tools.mjs.
import { capture } from './tools.mjs';

const budget = [['Item', 'Plan', 'Actual'], ['Rent', '900', '900'], ['Food', '400', '372'], ['Travel', '150', '210'], ['Sum', '=SUM(B2:B4)', '=SUM(C2:C4)']];

await capture('protect', async (t) => {
  const { page } = t;
  await t.book('Plan', { Budget: budget }, { width: 760, height: 900 });
  await t.style('A1:C1', { b: true }); await t.style('B1:C1', { h: 'right' });

  await t.go('B2:B4');
  await t.menu('Sheet', 'Lock cells…');
  const locks = t.panel('Lock cells');
  await locks.getByRole('textbox').fill('Agreed in June');
  await t.button('Lock B2:B4', locks);
  await t.wait(500); await t.closeMessages(); await t.away();
  await t.save('locks', 'The Lock cells panel with one locked range and its reason', await t.panelTo(locks, locks.getByRole('button', { name: 'Protect sheet…' })));
  await t.button('Close Lock cells', locks);
  await t.go('B3'); await t.type('5'); await t.wait(400);
  const card = page.locator('.lock-popover');
  await t.save('locked', 'A locked cell says who can change it and why it is locked', { x: 0, y: 146, width: 490, height: 24 * 11 });
  await t.press('Escape');

  await t.book('Plan', { Budget: budget }, { width: 760, height: 900 });
  await t.style('A1:C1', { b: true }); await t.style('B1:C1', { h: 'right' });
  await t.go('C2:C4');
  await t.menu('Sheet', 'Protect sheet…');
  const protect = t.dialog();
  await t.button('Add C2:C4', protect);
  await t.saveDialog('protect-sheet', 'The Protect sheet dialog with C2 to C4 left open', protect, 560);
  await t.button('Protect sheet', protect);
  await t.wait(600); await t.closeMessages();
  await t.go('B3'); await t.type('5'); await t.wait(400);
  await t.save('protected', 'A protected cell says why it cannot be changed, with buttons for an owner', { x: 0, y: 146, width: 490, height: 24 * 11 });
});
