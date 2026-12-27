// Makes the pictures of /docs/guides/database-to-report/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/database-to-report.mjs
//
// It needs a PostgreSQL server for tests on this computer, with a user who may create databases, in PGHOST, PGPORT,
// PGUSER and PGPASSWORD. It DROPS and makes the database `shop` and the role `alephgrid_read` of public/samples/shop.sql.
import { execFileSync } from 'node:child_process';
import { captureGuide, tableHands } from './guide.mjs';

const sql = (name) => new URL(`../../public/samples/${name}`, import.meta.url).pathname;
const psql = (...args) => execFileSync('psql', ['-q', '-v', 'ON_ERROR_STOP=1', ...args], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
const port = process.env.PGPORT ?? '5432';
if (!['127.0.0.1', 'localhost'].includes(process.env.PGHOST)) throw new Error('Set PGHOST to 127.0.0.1: this script drops a database.');

const prepare = () => {
  psql('-d', 'postgres', '-c', 'DROP DATABASE IF EXISTS shop', '-c', 'DROP ROLE IF EXISTS alephgrid_read');
  psql('-d', 'postgres', '-f', sql('shop.sql'));
};

await captureGuide('database-to-report', async (hands) => {
  const s = tableHands(hands);
  const { page, width, phone, save, go, press, menu, quiet, inside, resize, fit, expect, wait, time, toast, dialog } = s;
  const wide = phone ? 492 : 720;

  // 2. Connect.
  await page.getByRole('button', { name: /^Blank workbook/ }).click();
  await page.getByRole('grid').first().waitFor();
  await wait(800);
  await resize(wide, 900);
  await menu('Data', /^Get data/);
  await dialog.getByRole('button', { name: 'Postgres', exact: true }).or(dialog.getByRole('tab', { name: 'Postgres', exact: true })).first().click();
  for (const [name, value] of [['Host', 'localhost'], ['Database', 'shop'], ['Port', port], ['User', 'alephgrid_read'], ['Password', 'read-only-example']]) {
    await dialog.getByLabel(name, { exact: true }).fill(value);
  }
  await dialog.locator('.gd-pane').evaluate((e) => { e.scrollTop = 0; });
  await wait(400);
  await save('connect', 'The Get data window with the address of the database', await inside(dialog));
  await time('connect', () => dialog.getByRole('button', { name: 'Connect', exact: true }).click(), dialog.getByText('Connected · 1 table you can read'));
  await dialog.getByText('sales.orders').click();
  await dialog.getByText('First 50 rows').waitFor();
  await wait(500);
  await page.mouse.move(2, 2);
  await wait(300);
  await save('choose', 'The table sales.orders with its first rows', await inside(dialog));
  await dialog.getByText('More options').click();
  await dialog.getByLabel(/Last-changed column/).first().fill('updated_at');
  await time('add 20,000 rows', () => dialog.getByRole('button', { name: 'Add to workbook' }).click(), toast('orders: 20,000 rows added.'));
  await quiet();

  // 3. The schedule.
  const chip = page.locator('.source-chip-main');
  await fit(17);
  await go('A2');
  await chip.click();
  await wait(500);
  const card = page.getByRole('dialog').filter({ hasText: 'Connection: shop on localhost' });
  await save('source', 'The connected table and what can be done with its source', await page.screenshot());
  await card.getByRole('combobox').first().click();
  await wait(300);
  expect('the schedules', (await page.getByRole('option').allInnerTexts()).join(', '), 'Only when you ask, Every 15 minutes, Hourly, Every 6 hours, Daily at');
  await press('Escape', 'Escape');
  await quiet();

  // 4. The pivot table.
  await resize(phone ? 460 : 800, 740);
  await go('A2');
  await menu('Insert', /^Pivot table/);
  await page.getByRole('dialog').getByRole('button', { name: /^(Create|Insert)$/ }).click();
  await page.getByText('Pivot table fields').waitFor();
  const panel = page.locator('aside.right-panel');
  for (const field of [/region/, /product/, /amount/]) {
    await panel.getByRole('checkbox', { name: field }).check();
    await wait(500);
  }
  await panel.locator('button', { hasText: /^product$/ }).last().click();
  await page.getByRole('menuitem', { name: 'Move to Columns' }).click();
  await wait(1200);
  await panel.evaluate((e) => { for (const n of [e, ...e.querySelectorAll('*')]) n.scrollTop = 0; });
  await page.mouse.move(2, 2);
  await wait(300);
  await save('pivot', 'The fields of the pivot table', await (phone ? inside(panel) : page.screenshot()));
  await panel.getByRole('button', { name: /^Close/ }).first().click();
  await wait(400);

  // 5. The chart.
  await resize(1200, 860);
  await go('A2:F6');
  await menu('Insert', /^Chart/);
  await wait(1000);
  await page.getByTitle('Edit this chart (Enter)').click();
  await wait(600);
  await panel.getByRole('button', { name: 'Stacked' }).or(panel.getByRole('radio', { name: 'Stacked' })).first().click();
  await panel.getByLabel('Title', { exact: true }).fill('Sales by region and product, 2026');
  await press('Tab');
  await wait(500);
  await panel.getByRole('button', { name: /^Close/ }).first().click();
  await press('Escape');
  await go('A1');
  const chart = page.locator('.sheet-chart').first();
  const from = await chart.boundingBox(), grid = await page.locator('.grid-host').first().boundingBox();
  await page.mouse.move(from.x + 60, from.y + 22);
  await page.mouse.down();
  await page.mouse.move(400, 350, { steps: 10 });
  await page.mouse.move(grid.x + 51 + 60, grid.y + 24 + 8 * 24 + 22, { steps: 10 });
  await page.mouse.up();
  await wait(800);
  await press('Escape');
  await quiet();
  const total = async () => { await go('G7'); return page.getByRole('combobox', { name: 'Cell value or formula' }).inputValue(); };
  console.log('grand total', await total());

  // 6. A month later: December is in the database. Refresh brings it in, and the report follows.
  psql('-d', 'shop', '-f', sql('shop-december.sql'));
  await page.getByText('orders', { exact: true }).last().click();
  await wait(600);
  await time('refresh', () => page.locator('.source-chip-refresh').click(), toast('orders refreshed: 1 row changed, 1,900 added.'));
  await fit(17);
  await go('A2');
  await page.mouse.move(2, 2);
  await wait(300);
  await save('refresh', 'What the refresh brought in', await page.screenshot());
  await quiet();
  await resize(1200, 860);
  await page.getByText('Pivot', { exact: true }).last().click();
  await wait(1200);
  const truth = psql('-At', '-d', 'shop', '-c', 'SELECT sum(amount) FROM sales.orders').trim();
  console.log('grand total', await total(), 'in the database', truth);
  expect('the total', Number((await total()).replaceAll(',', '')), Number(truth));
  await fit(22);
  await go('A1');
  await wait(400);
  await save('report', 'The report: a pivot table and a chart', await page.screenshot());

  // 7. Print and keep a version.
  await resize(800, 640);
  await menu('File', /^Print/);
  await page.getByText('2 pages at 100%').waitFor();
  await page.getByRole('button', { name: 'Fit all columns on one page' }).click();
  await page.getByText(/^1 page at/).waitFor();
  console.log(await page.getByText(/^1 page at/).innerText());
  await wait(600);
  await page.mouse.move(2, 2);
  await save('print', 'The print window with the report on one page', phone ? await s.clip(0, 0, 460, 440) : await page.screenshot());
  await page.getByRole('button', { name: 'Save page setup' }).click();
  await wait(500);
  if (await page.getByText(/^1 page at/).isVisible()) await press('Escape');
  await wait(500);
  await quiet();
  await resize(wide, 700);
  await menu('File', /^Save a version/);
  await page.getByRole('dialog').getByRole('textbox').first().fill('December report');
  await time('save a version', () => page.getByRole('dialog').getByRole('button', { name: 'Save version' }).click(), toast('Version “December report” saved.'));
  await quiet();
  await menu('File', /^Versions/);
  const versions = page.getByRole('dialog', { name: 'Versions' });
  await versions.getByText('December report').waitFor();
  await wait(500);
  await save('versions', 'The list of versions with December report', await inside(versions));
  console.log(s.times);
}, { prepare, plain: true });
