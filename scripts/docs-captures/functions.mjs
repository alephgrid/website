// Makes the pictures of /docs/functions/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/functions.mjs
//
// It goes through the first example of the page: the function MARGIN, its trial, its test and its use.
import { capturePage } from './session.mjs';

await capturePage('functions', async (s) => {
  const { page, width, save, field, go, type, press, menu, quiet, inside, resize, expect, wait } = s;
  await page.getByRole('button', { name: /^New workbook|^Blank workbook/ }).first().click();
  await page.getByRole('grid').first().waitFor();
  await wait(800);
  await resize(width, 940);
  await menu('Formulas', /^Custom functions/);
  const panel = page.locator('aside.right-panel', { has: page.locator('.fn-panel') }).or(page.locator('.fn-panel')).first();
  await panel.getByRole('button', { name: 'New function' }).first().click();
  await panel.getByRole('textbox', { name: 'Name' }).fill('MARGIN');
  await panel.getByRole('textbox', { name: 'Arguments' }).fill('revenue, cost');
  await panel.getByRole('textbox', { name: 'Description' }).fill('The part of the revenue that is left after the cost.');
  await panel.getByRole('textbox', { name: 'Calculation' }).fill('IF(revenue=0,0,(revenue-cost)/revenue)');
  await panel.getByRole('textbox', { name: 'Try with revenue' }).fill('100');
  await panel.getByRole('textbox', { name: 'Try with cost' }).fill('60');
  await panel.getByRole('button', { name: 'Run', exact: true }).click();
  await panel.getByText('0.4', { exact: true }).waitFor();
  await panel.evaluate((el) => { for (const n of [el, ...el.querySelectorAll('*')]) n.scrollTop = 0; });
  await page.evaluate(() => document.activeElement?.blur());
  await quiet();
  await save('margin', 'The function MARGIN in the editor, tried with 100 and 60', await inside(panel));

  // What the page says next: a test, then a save, then a call in a cell.
  await panel.getByRole('tab', { name: 'Tests' }).click();
  await panel.getByRole('button', { name: 'Add test' }).click();
  for (const [name, value] of [['Test 1 revenue', '100'], ['Test 1 cost', '60'], ['Test 1 expected', '0.4']]) await panel.getByRole('textbox', { name, exact: true }).fill(value);
  await panel.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Saved MARGIN.').waitFor();
  await page.keyboard.press('Escape');
  const close = page.getByRole('button', { name: 'Close custom functions' });
  if (await close.isVisible()) await close.click();
  await resize(width, 500);
  for (const [cell, value] of [['B2', '100'], ['C2', '60'], ['D2', '=MARGIN(B2,C2)']]) { await go(cell); await type(value); await press('Enter'); await wait(500); }
  await wait(800);
  await go('D2');
  expect('the formula of D2', (await field.inputValue()).toUpperCase(), '=MARGIN(B2,C2)');
  expect('the value of D2', (await page.locator('[role=gridcell][aria-selected=true]').first().innerText()).trim(), '0.4');
});
