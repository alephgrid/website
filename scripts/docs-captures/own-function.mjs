// Makes the pictures of /docs/guides/own-function/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/own-function.mjs
//
// The data is public/samples/parcels.csv, made by parcels.mjs, and the Python function is
// public/samples/litres.py. The Python runtime is made from the `python3` of this computer.
import { execFileSync } from 'node:child_process';
import { bin } from './app.mjs';
import { captureGuide, sample, tableHands } from './guide.mjs';
import { parcels } from './parcels.mjs';

const litres = sample('litres.py').toString();
const prepare = ({ demo }) => execFileSync(bin, ['python-runtime', 'create', '--python', process.env.PYTHON ?? 'python3', './my-runtime'], { cwd: demo });

await captureGuide('own-function', async (hands) => {
  const s = tableHands(hands);
  const { page, grid, phone, save, press, type, menu, quiet, clip, inside, resize, wait, toast, dialog, expect } = s;
  const wide = 800;
  const saved = async () => { await wait(200); await page.locator('.status-text[data-state="saved"]').waitFor({ timeout: 60_000 }); };
  const go = async (cell) => {
    await saved();
    await grid.focus();
    await press('ControlOrMeta+g');
    const window = page.getByRole('dialog', { name: 'Go to' });
    await window.getByRole('combobox').fill(cell);
    await press('Enter');
    await window.waitFor({ state: 'detached' });
    await wait(200);
  };
  const put = async (cell, value) => { await go(cell); await type(value, 3); await press('Enter'); await saved(); };
  const value = async (cell) => { await go(cell); const at = page.locator('[role=gridcell][aria-selected=true]').first(); for (let n = 0; n < 200; n++) { const text = (await at.innerText().catch(() => '')).trim(); if (/\d/.test(text)) return text; await wait(100); } return ''; };
  const sheet = async (name) => { await saved(); await page.getByRole('tab', { name, exact: true }).click(); await wait(500); };
  const panel = page.locator('aside.right-panel', { has: page.locator('.fn-panel') }).or(page.locator('.fn-panel')).first();
  const fill = (name, text) => panel.getByRole('textbox', { name, exact: true }).fill(text);
  const press2 = (name) => panel.getByRole('button', { name, exact: true }).click();
  const tab = async (name) => { await panel.getByRole('tab', { name }).click(); await wait(200); };
  const window = page.getByRole('dialog', { name: /^Add column/ });
  const addColumn = async (name, formula) => {
    await page.getByRole('button', { name: 'Add column', exact: true }).first().click();
    await window.locator('input').first().fill(name);
    await window.getByPlaceholder(/^=IF/).fill(formula);
    await window.getByRole('button', { name: 'Add column' }).click();
    await window.waitFor({ state: 'detached' });
    await saved();
  };
  const toTop = () => panel.evaluate((p) => { for (const e of [p, ...p.querySelectorAll('*')]) if (e.scrollTop) e.scrollTop = 0; });
  // The panel alone on a phone, the whole window otherwise.
  const withPanel = () => (phone ? inside(panel) : page.screenshot());

  await page.getByRole('button', { name: /^Blank workbook/ }).click();
  await grid.waitFor();
  await wait(800);
  await resize(1100, 700);
  await menu('Data', /^Get data/);
  await dialog.locator('input[type=file]').setInputFiles({ name: 'parcels.csv', mimeType: 'text/csv', buffer: Buffer.from(parcels) });
  await dialog.getByRole('button', { name: 'Add to workbook' }).click();
  await toast('added').waitFor();
  await quiet();

  // 2. The function.
  await menu('Formulas', /^Custom functions/);
  await press2('New function');
  await fill('Name', 'SHIPPING');
  await fill('Arguments', 'weight, express');
  await fill('Description', 'The price to send one parcel, from its weight in kg.');
  await fill('Calculation', 'IF(weight<=1,5,IF(weight<=5,8,8+ROUNDUP(weight-5,0)*1.5))*IF(express,2,1)');
  await fill('Try with weight', '7.2');
  await fill('Try with express', 'TRUE');
  await press2('Run');
  await panel.getByRole('button', { name: 'Keep as a test' }).waitFor();
  await resize(wide, 1080);
  await quiet();
  await toTop();
  await save('function', 'The new function SHIPPING, tried with 7.2 and TRUE', await inside(panel));

  // 3. Its tests, with one wrong expectation.
  await tab('Tests');
  for (const [i, row] of [['0.5', 'FALSE', '5'], ['5', 'FALSE', '8'], ['7.2', 'TRUE', '24']].entries()) {
    await press2('Add test');
    for (const [name, text] of [['weight', row[0]], ['express', row[1]], ['expected', row[2]]]) await fill(`Test ${i + 1} ${name}`, text);
  }
  await press2('Save');
  await panel.getByText('Not saved: a test fails.').waitFor();
  await panel.getByText('1 of 3 failed').waitFor();
  await resize(wide, 640);
  await quiet();
  await save('tests', 'Three tests, of which one fails, and the message that the function is not saved', await withPanel());
  await fill('Test 3 expected', '25');
  await press2('Save');
  await toast('Saved SHIPPING.').waitFor();
  await press2('Close custom functions');
  await quiet();

  // 4. A column and a cell.
  await resize(1100, 700);
  await addColumn('price', '=SHIPPING([@weight], [@express])');
  expect('price of parcel 2', await value('E3'), '8.0');
  await quiet();
  await resize(wide, 560);
  await go('E2');
  await quiet();
  await save('price', 'The column price, which SHIPPING calculates for each parcel', phone ? await clip(175, Math.round((await grid.boundingBox()).y), 435, 320) : await page.screenshot());
  await resize(1100, 700);
  await sheet('Sheet1');
  for (const [cell, text] of [['A1', 'Weight'], ['B1', 'Express'], ['C1', 'Price'], ['A2', '12'], ['B2', 'TRUE'], ['C2', '=SHIPPING(A2, B2)']]) await put(cell, text);
  expect('price in a cell', await value('C2'), '37');

  // 5. A new price, and back.
  await sheet('parcels');
  await menu('Formulas', /^Custom functions/);
  if (!(await panel.getByRole('tab', { name: 'Function' }).count())) await panel.getByText('SHIPPING(weight, express)').click();
  await tab('Function');
  await fill('Calculation', 'IF(weight<=1,5,IF(weight<=5,9,9+ROUNDUP(weight-5,0)*1.5))*IF(express,2,1)');
  await tab('Tests');
  await fill('Test 2 expected', '9');
  await fill('Test 3 expected', '27');
  await press2('Save');
  await panel.getByRole('tab', { name: /Versions\s*2/ }).waitFor();
  await wait(4000);
  expect('new price of parcel 2', await value('E3'), '9.0');
  await tab(/Versions/);
  await press2('Use version 1');
  await panel.getByText('Recalculates 1 Table column').waitFor();
  await resize(wide, 560);
  await quiet();
  await save('versions', 'The Versions tab, with what going back to version 1 calculates again', await withPanel());
  await press2('Use version 1');
  await toast('SHIPPING uses version 1 now.').waitFor();
  await wait(4000);
  expect('old price of parcel 2', await value('E3'), '8.0');

  // 7. The Python function.
  await press2('All custom functions');
  await press2('New function');
  await s.choose(panel, 'Language', 'Python');
  await fill('Name', 'LITRES');
  await fill('Arguments', 'size: text');
  await fill('Description', 'The volume of a box in litres, from a size as people type it.');
  await fill('Calculation', litres);
  await fill('Try with size', '400 x 300 x 200 mm');
  await press2('Run');
  await press2('Keep as a test');
  await resize(wide, 1140);
  await quiet();
  await toTop();
  await save('python', 'The Python function LITRES, tried with 400 x 300 x 200 mm', await inside(panel));
  await tab('Tests');
  await press2('Add test');
  await fill('Test 2 size', '0.6 × 0.4 × 0.4 m');
  await fill('Test 2 expected', '96');
  await press2('Add test');
  await fill('Test 3 size', 'tube');
  await press2('Run tests');
  await panel.getByText('All 3 tests passed').waitFor();
  await press2('Save');
  await toast('Saved LITRES.').waitFor();

  // 8. Two columns.
  await resize(1100, 700);
  await tab('Function');
  await panel.getByRole('button', { name: /^Add as a column/ }).click();
  await window.locator('input').first().fill('litres');
  await page.mouse.move(2, 2);
  await quiet();
  await save('add-column', 'The window Add column, of the type SQL expression, with the formula =LITRES([size])', await inside(window));
  await window.getByRole('button', { name: 'Add column' }).click();
  await window.waitFor({ state: 'detached' });
  await press2('Close custom functions');
  expect('litres of parcel 2', await value('F3'), '15.62');
  await addColumn('final_price', '=SHIPPING(MAX([@weight], [@litres]/5), [@express])');
  expect('final price of parcel 27', await value('G28'), '30.5');
  await go('A1');
  await go('G2');
  await quiet();
  await resize(wide, 800);
  await wait(4000);
  await quiet();
  const top = Math.round((await grid.boundingBox()).y);
  await save('result', 'The Table with the columns price, litres and final_price', phone ? await clip(175, top, 566, 800 - top - 32) : await page.screenshot());
  await resize(1100, 700);
  await sheet('Sheet1');
  for (const [cell, text] of [['A4', 'By weight'], ['C4', '=SUM(parcels[price])'], ['A5', 'By weight or size'], ['C5', '=SUM(parcels[final_price])']]) await put(cell, text);
  expect('total by weight', await value('C4'), '58062');
  expect('total by weight or size', await value('C5'), '63931.5');

  // 9. The sizes that the function could not read.
  await sheet('parcels');
  await wait(3000);
  await s.columnMenu('G1', /^Convert to values/);
  await toast('final_price holds values now').waitFor({ timeout: 60_000 });
  await saved();
  await quiet();
  await wait(3000);
  // The window of the filter needs this height.
  await resize(1100, 900);
  await s.columnMenu('F1', /^Filter by values/);
  const filter = page.getByRole('dialog', { name: /Filter litres/ }).or(page.locator('[role=dialog]').filter({ hasText: 'Filter litres' })).last();
  await filter.getByText('8 values in 3,000 rows.').waitFor({ timeout: 60_000 });
  await filter.getByText('Select all').click();
  await filter.getByText('(Empty)').click();
  await filter.getByRole('button', { name: 'Apply' }).click();
  await page.getByText(/12 of 3,000 rows/).first().waitFor({ state: 'attached', timeout: 60_000 });
  await wait(2500);
  await quiet();
  await resize(wide, 560);
  await quiet();
  await save('unread', 'The filter on litres, with the 12 parcels whose size is tube', phone ? await clip(175, Math.round((await grid.boundingBox()).y), 566, 26 + 28 + 13 * 24) : await page.screenshot());
}, { args: ['--python-runtime', './my-runtime'], prepare });
