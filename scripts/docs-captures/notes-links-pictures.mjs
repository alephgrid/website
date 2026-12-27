// Makes the pictures of /docs/tools/notes-links-pictures/. See tools.mjs.
import sharp from 'sharp';
import { capture } from './tools.mjs';

// The picture that is put in the sheet: a drawing of a mug.
const mug = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#e7f3ee"/>
<path d="M300 130h36a44 44 0 0 1 0 100h-36" fill="none" stroke="#057a55" stroke-width="20"/><path d="M140 100h170v130a50 50 0 0 1-50 50h-70a50 50 0 0 1-50-50z" fill="#057a55"/></svg>`)).resize(240).png().toBuffer();
const stock = [['Item', 'Stock', 'Supplier'], ['Mug', '40', 'Nordic Clay'], ['Lamp', '12', 'Light House'], ['Chair', '6', 'Birch and Co']];

await capture('notes-links-pictures', async (t) => {
  const { page } = t;
  await t.book('Stock', { Stock: stock }, { width: 760, height: 900 });
  await t.style('A1:C1', { b: true }); await t.style('B1', { h: 'right' });

  // A link.
  await t.go('C2');
  await t.menu('Insert', 'Link…');
  await t.dialog().getByLabel('Web address').fill('https://example.com/nordic-clay');
  await t.saveDialog('link-dialog', 'The Link dialog with a web address', t.dialog());
  await t.button('Add link', t.dialog());
  await t.wait(400); await t.closeMessages(); await t.go('A1'); await t.go('C2'); await t.wait(500); await t.away();
  await t.save('link', 'The card of a cell with a link', { x: 0, y: 146, width: 680, height: 24 * 7 });
  await t.save('link-phone', 'The same card, for a phone', { x: 259, y: 146, width: 421, height: 24 * 7 });

  // A note.
  await t.go('B4');
  await t.menu('Insert', 'Note…');
  await t.dialog().getByRole('textbox').fill('Counted by hand on Friday.');
  await t.button('Save note', t.dialog());
  await t.wait(400); await t.closeMessages(); await t.go('A1'); await t.go('B4'); await t.wait(500); await t.away();
  await t.save('note', 'The card of a cell with a note, and the mark in its corner', { x: 0, y: 146, width: 500, height: 24 * 9 });

  // Comments.
  await page.setViewportSize({ width: 1000, height: 900 });
  await t.go('B3');
  await t.menu('Insert', 'Comment…');
  await t.dialog().getByRole('textbox').fill('Do we order more lamps this month?');
  await t.button('Comment', t.dialog());
  await t.wait(600); await t.closeMessages();
  if (!(await page.getByRole('complementary').count())) await t.menu('View', 'Show comments');
  await t.wait(500);
  const panel = page.getByRole('complementary').last();
  await t.away();
  await t.save('comments', 'The Comments panel with one open comment on B3', await t.panelTo(panel, panel.getByRole('button', { name: 'Resolve' }), 26));
  await panel.getByRole('button', { name: /^Close/ }).click();

  // A picture over the cells.
  await page.setViewportSize({ width: 760, height: 900 });
  const choose = async (where) => { const waiting = page.waitForEvent('filechooser'); await t.menu('Insert', 'Picture', where); await (await waiting).setFiles({ name: 'mug.png', mimeType: 'image/png', buffer: mug }); await t.wait(1200); };
  await t.go('B6'); await choose('Picture over the cells…');
  await t.closeMessages(); await t.away();
  await t.save('picture', 'A picture over the cells, with the squares that size it and the button Edit', { x: 0, y: 146, width: 470, height: 24 * 16 });

  // Shapes.
  await t.book('Shapes', { Plan: [['Step', 'Days'], ['Design', '5'], ['Build', '12'], ['Test', '4']] }, { width: 760, height: 900 });
  await t.go('C2'); await t.menu('Insert', 'Shape', 'Callout'); await t.wait(500);
  await page.locator('.sheet-shape').first().dblclick(); await t.wait(300);
  await page.getByLabel('Text of the shape').fill('Needs two people');
  await t.press('Escape'); await t.wait(400); await t.away();
  await t.save('shape', 'A callout with text, and the bar with its fill, outline, text and order', { x: 0, y: 146, width: 660, height: 24 * 8 });
  await t.save('shape-phone', 'The same callout, for a phone', { x: 200, y: 146, width: 460, height: 24 * 8 });

  // Symbols.
  await t.go('A8'); await t.menu('Insert', 'Symbol…');
  await t.saveDialog('symbols', 'The Symbols dialog', t.dialog());
});
