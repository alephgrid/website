// Makes the pictures of /docs/analyze/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/analyze.mjs
//
// The data is public/samples/orders.csv.
import { capturePage } from './session.mjs';
import { sample } from './orders.mjs';

await capturePage('analyze', async (s) => {
  const { page, width, phone, save, go, menu, quiet, inside, resize, wait } = s;
  await s.orders(sample);

  // 1. Summarize: the panel, then the sheet it writes.
  await resize(width, phone ? 712 : 764);
  await go('B3');
  await menu('Data', /^Summarize/);
  const panel = page.locator('aside.right-panel');
  await panel.waitFor();
  await wait(800);
  await quiet();
  await save('summarize', 'The Summarize panel for orders', phone ? await inside(panel) : await page.screenshot());

  // 2. Analyze: the pane, and the result under the grid.
  await page.keyboard.press('Escape');
  await resize(phone ? width : 800, phone ? 700 : 860);
  await go('B3');
  await menu('Data', /^Analyze/);
  const pane = page.locator('.analyze-pane');
  await pane.getByRole('button', { name: 'Run', exact: true }).click();
  await wait(1500);
  await pane.evaluate((el) => { for (const n of [el, ...el.querySelectorAll('*')]) n.scrollTop = 0; });
  await quiet();
  await save('analyze', 'The Analyze pane and its result: the sum of amount for each region', phone ? await inside(pane) : await page.screenshot()); // on a phone the pane covers the result
});
