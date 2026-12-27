// Makes the pictures of /docs/big-tables/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/big-tables.mjs
//
// The data is public/samples/orders.csv.
import { capturePage } from './session.mjs';
import { sample } from './orders.mjs';

await capturePage('big-tables', async (s) => {
  const { page, save, go, press, fit, wait } = s;
  await s.orders(sample);

  // The filter of the region column, with the number of rows of every value.
  await fit(21);
  await go('B2');
  await press('Alt+ArrowDown');
  await page.getByText('4 values in 24,000 rows').waitFor();
  await wait(600);
  await page.mouse.move(2, 2);
  await save('filter', 'The filter of the region column: each value with the number of its rows', await page.screenshot());
});
