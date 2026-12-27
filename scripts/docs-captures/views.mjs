// Makes the pictures of /docs/tools/views/. See tools.mjs.
import { capture } from './tools.mjs';

const rows = [['Item', 'Jan', 'Feb', 'Mar', 'Total', 'Plan'], ...Array.from({ length: 40 }, (_, i) => [`Item ${i + 1}`, ...Array.from({ length: 3 }, (_, m) => String(10 + (i * 7 + m * 13) % 50)), `=SUM(B${i + 2}:D${i + 2})`, '100'])];

await capture('views', async (t) => {
  const { page } = t;
  await t.book('Months', { Sales: rows }, { width: 600, height: 520 });
  await t.style('A1:F1', { b: true }); await t.style('B1:F1', { h: 'right' });
  await t.go('A1');
  await t.menu('View', 'Freeze', 'Freeze rows 1–1'); await t.wait(300);
  await page.locator('.grid-host').hover(); await page.mouse.wheel(0, 24 * 12); await t.wait(500); await t.away();
  await t.save('freeze', 'Row 1 stays at the top while the rows below scroll', { x: 0, y: 146, width: 470, height: 24 * 10 });
  await t.menu('View', 'Freeze', 'Unfreeze rows');
  await t.go('A1'); await t.go('C8');
  await t.menu('View', 'Split', 'Split into four panes'); await t.wait(700); await t.closeMessages(); await t.away();
  await t.save('split', 'Four panes, split above and left of C8', { x: 0, y: 146, width: 570, height: 24 * 13 });
  await t.menu('View', 'Split', 'Remove split'); await t.wait(300);
  await t.go('A1'); await t.menu('View', 'Gridlines'); await t.menu('View', 'Row and column headings'); await t.wait(400); await t.away();
  await t.save('no-gridlines', 'The sheet without gridlines and without row and column headings', { x: 0, y: 146, width: 520, height: 24 * 9 });
  await t.menu('View', 'Gridlines'); await t.menu('View', 'Row and column headings');
  await t.go('E2'); await t.menu('Formulas', 'R1C1 references'); await t.wait(500); await t.away();
  await t.save('r1c1', 'With R1C1 references the columns have numbers', { x: 0, y: 110, width: 570, height: 205 });
});
