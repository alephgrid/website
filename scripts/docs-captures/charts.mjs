// Makes the pictures of /docs/tools/charts/. See tools.mjs.
import { capture } from './tools.mjs';

const months = [['Month', 'Online', 'Shop'], ['Jan', '120', '90'], ['Feb', '135', '84'], ['Mar', '150', '95'], ['Apr', '142', '101'], ['May', '171', '98'], ['Jun', '188', '110']];

await capture('charts', async (t) => {
  const { page } = t;
  const chart = page.getByRole('region', { name: 'Chart' }), tools = page.getByRole('toolbar', { name: 'Chart tools' });
  const type = async (name) => { await tools.getByRole('combobox', { name: 'Chart type' }).click(); await page.getByRole('option', { name, exact: true }).click(); await t.wait(700); };
  const big = { width: 1180, height: 1000 };

  // Insert: the chart, and the bar under it.
  await t.book('Year', { Sales: months }, big);
  await t.go('A1:C7');
  await t.menu('Insert', 'Chart');
  await tools.waitFor();
  await t.away(); await t.wait(500);
  await t.save('chart', 'A line chart with the bar of tools under it', await t.around([chart, tools], 8));

  // The panel, from Type to Data.
  await t.button('Edit', tools);
  const panel = t.panel('Chart');
  await panel.waitFor();
  await t.away(); await t.wait(400);
  await t.save('panel', 'The Chart panel: the types, and the titles', await t.panelTo(panel, panel.getByRole('textbox', { name: 'Subtitle' })));

  // A trendline with its equation.
  await panel.getByRole('button', { name: 'Add a trendline' }).click();
  await t.wait(500);
  const equation = panel.getByText(/equation/i).first();
  await equation.click();
  await t.wait(500);
  await t.button('Close Chart', panel);
  await t.go('A12'); await t.away(); await t.wait(300);
  await t.save('trendline', 'The line chart with a trendline and its equation', await t.around([chart], 2));

  // A combo chart with a right axis.
  await t.book('Combo', { Sales: [['Month', 'Orders', 'Average order'], ['Jan', '1200', '31.5'], ['Feb', '1350', '30.2'], ['Mar', '1500', '33.8'], ['Apr', '1420', '35.1'], ['May', '1710', '34.4'], ['Jun', '1880', '37']] }, big);
  await t.go('A1:C7'); await t.menu('Insert', 'Chart'); await tools.waitFor(); await type('Combo');
  await t.go('A12'); await t.away(); await t.wait(300);
  await t.save('combo', 'A combo chart: orders as bars, the average order as a line on the right axis', await t.around([chart], 2));

  // A waterfall chart with a total.
  await t.book('Waterfall', { Cash: [['Step', 'Amount'], ['Start', '500'], ['Sales', '320'], ['Rent', '-180'], ['Wages', '-210'], ['Refunds', '-40'], ['Total', '390']] }, big);
  await t.go('A1:B7'); await t.menu('Insert', 'Chart'); await tools.waitFor(); await type('Waterfall');
  await t.go('A12'); await t.away(); await t.wait(300);
  await t.save('waterfall', 'A waterfall chart from a start of 500 to a total of 390', await t.around([chart], 2));

  // A histogram of a Table: the server counts every row.
  await t.book('Histogram', {}, { width: 1300, height: 1000, tables: { deliveries: 'SELECT i AS id, round(20 + 30 * ((i * 7919) % 1000 / 1000.0 + (i * 104729) % 997 / 997.0 + (i * 1299709) % 991 / 991.0), 1) AS minutes FROM range(1, 24001) r(i)' } });
  await t.go('B2'); await t.press('Control+Space'); await t.wait(300);
  await t.menu('Insert', 'Chart'); await tools.waitFor(); await t.wait(500);
  if ((await tools.getByRole('combobox').innerText()).trim() !== 'Histogram') await type('Histogram');
  await t.go('A12'); await t.away(); await t.wait(500);
  await t.save('histogram', 'A histogram of the column minutes', await t.around([chart], 2));

  // Sparklines.
  await t.book('Sparklines', { Stock: [['Item', 'Jan', 'Feb', 'Mar', 'Trend'], ['Mug', '40', '55', '32'], ['Lamp', '12', '18', '25'], ['Chair', '30', '22', '19'], ['Clock', '15', '15', '21']] }, { width: 700, height: 640 });
  await t.style('A1:E1', { b: true });
  await t.style('B1:D1', { h: 'right' });
  await t.go('E2:E5');
  await t.menu('Insert', 'Sparklines…');
  const lines = t.dialog();
  await t.saveDialog('sparkline-dialog', 'The dialog for sparklines, with the numbers and the cells to draw in', lines);
  await t.button('Insert', lines);
  await t.wait(500); await t.closeMessages();
  await t.go('A8'); await t.away();
  await t.save('sparklines', 'A small line in E2 to E5 for the three months of each row', await t.grid('E6'));
});
