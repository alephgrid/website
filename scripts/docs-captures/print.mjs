// Makes the pictures of /docs/tools/print/. See tools.mjs.
import { capture } from './tools.mjs';

const rows = [['Item', 'Region', 'Month', 'Qty', 'Amount'], ...Array.from({ length: 90 }, (_, i) => [['Mug', 'Lamp', 'Chair', 'Clock', 'Basket'][i % 5], ['North', 'South', 'East'][i % 3], ['Jan', 'Feb', 'Mar', 'Apr'][i % 4], String(1 + (i * 5) % 7), String(20 + (i * 37) % 300)])];

await capture('print', async (t) => {
  const { page } = t;
  await t.book('Orders', { Orders: rows }, { width: 1100, height: 760 });
  await t.style('A1:E1', { b: true }); await t.style('D1:E1', { h: 'right' });
  await t.go('A1');
  await t.menu('File', 'Print…');
  const view = page.getByRole('dialog', { name: 'Print' });
  await view.locator('.print-leaf').first().waitFor();
  await view.getByLabel('Rows to repeat at top').fill('1');
  await view.getByLabel('Rows to repeat at top').press('Tab');
  await view.getByRole('combobox', { name: 'Footer' }).click();
  await page.getByRole('option', { name: /^Page 1 of \d+$/ }).click();
  await t.wait(900); await t.away();
  await page.setViewportSize({ width: 1100, height: 1500 }); await t.wait(500);
  const start = await view.getByRole('heading', { name: 'Repeat on every page' }).boundingBox();
  await t.save('more-settings', 'The lower settings of the Print window: rows and columns to repeat, header, footer and page order', { x: Math.floor(start.x) - 12, y: Math.floor(start.y) - 12, width: 1100 - Math.floor(start.x) + 12, height: 474 });
  await page.setViewportSize({ width: 800, height: 720 }); await t.wait(500);
  await t.save('preview', 'The Print window with the pages of the sheet');
  await page.setViewportSize({ width: 460, height: 760 }); await t.wait(600);
  await t.save('preview-phone', 'The Print window on a narrow screen');
  await t.button('Save page setup', view);
  await t.wait(500);
  await t.button('Cancel', view);
  await t.wait(300);
  await page.setViewportSize({ width: 760, height: 640 });
  await t.go('A12'); await t.menu('Insert', 'Page break', 'Page break above row 12'); await t.wait(400);
  await t.menu('View', 'Page-break preview'); await t.wait(800); await t.closeMessages(); await t.away();
  await t.save('page-breaks', 'The page-break preview: a break set above row 12, and the numbers of the pages', await t.around([page.locator('.grid-host')], 0));
  await page.setViewportSize({ width: 530, height: 560 }); await t.wait(600);
  await t.save('page-breaks-phone', 'The page-break preview on a narrow screen', await t.around([page.locator('.grid-host')], 0));
});
