// Makes the pictures of /docs/sql-workspace/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/sql-workspace.mjs
//
// The data is public/samples/orders.csv; the query is the first one of the page.
import { capturePage } from './session.mjs';
import { sample } from './orders.mjs';

const QUERY = `SELECT product, round(sum(amount), 2) AS total
FROM orders
WHERE region = $region
GROUP BY product
ORDER BY total DESC`;

await capturePage('sql-workspace', async (s) => {
  const { page, phone, save, press, menu, quiet, inside, resize, wait } = s;
  await s.orders(sample);
  // Below 560 px the field of the parameter is too narrow to read.
  await resize(phone ? 560 : 800, 860);
  await menu('Tools', /^SQL workspace/);
  const dock = page.locator('.dock');
  await dock.getByRole('button', { name: 'Maximize SQL panel' }).click();
  await dock.getByRole('textbox', { name: 'SQL query' }).or(dock.getByLabel('SQL query')).first().click();
  await press('ControlOrMeta+a');
  await page.keyboard.insertText(QUERY);
  await dock.getByText('SQL', { exact: true }).first().click(); // closes the suggestions
  await wait(500);
  await dock.getByRole('textbox', { name: /region/ }).first().fill('East');
  await dock.getByRole('button', { name: 'Run', exact: true }).click();
  await dock.getByText(/^9 rows ·.* ms/).waitFor();
  await page.evaluate(() => document.activeElement?.blur());
  await wait(500);
  await quiet();
  await save('query', 'The SQL workspace with a query that has the parameter $region, and its result', await inside(dock));
});
