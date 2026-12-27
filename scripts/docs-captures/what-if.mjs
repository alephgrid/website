// Makes the pictures of /docs/tools/what-if/. See tools.mjs.
import { capture } from './tools.mjs';

await capture('what-if', async (t) => {
  const { page } = t;
  const open = async (item) => { await t.menu('Data', 'What-if analysis', item); await t.wait(200); };
  const width = async (cells, pixels) => {
    await t.go(cells); await t.menu('Format', 'Columns', 'Column width…');
    await t.dialog().getByRole('textbox').or(t.dialog().getByRole('spinbutton')).first().fill(String(pixels));
    await t.dialog().getByRole('button').last().click(); await t.wait(400);
  };
  const field = (box, name) => box.getByRole('textbox', { name });
  const loan = [['Loan', '20000'], ['Rate per year', '0.05'], ['Years', '5'], ['Payment', '=-PMT(B2/12,B3*12,B1)']];
  const size = { width: 760, height: 900 };

  await t.book('Loan', { Plan: loan }, size);
  await t.go('B4');
  await open('Goal seek…');
  const seek = t.dialog('Goal seek');
  await field(seek, 'To this result').fill('450');
  await field(seek, /^By changing this cell/).fill('B1');
  await t.button('Find', seek);
  await seek.getByRole('button', { name: 'Change B1' }).waitFor();
  await t.saveDialog('goal-seek', 'Goal seek found the loan that gives a payment of 450', seek);
  await t.button('Cancel', seek);

  // A data table of the payment, for three loans and three terms.
  await t.style('B1', { num_fmt: '#,##0' }); await t.style('B2', { num_fmt: '0%' });
  await t.fill([['=B4', '3', '4', '5'], ['15000'], ['20000'], ['25000']], 0, 'A6');
  await t.style('A7:A9', { num_fmt: '#,##0' }); await t.style('B7:D9', { num_fmt: '#,##0.00' });
  await t.go('A6:D9');
  await open('Data table…');
  const table = t.dialog('Data table');
  await field(table, /^Row input cell/).fill('B3');
  await field(table, /^Column input cell/).fill('B1');
  await t.saveDialog('data-table', 'The Data table dialog: years in the top row, loans in the left column', table);
  await t.button('Fill the table', table);
  await t.wait(600); await t.closeMessages();
  await t.go('A11'); await t.away();
  await t.save('data-table-result', 'The payment for three loans over three, four and five years', await t.grid('D10'));

  // Scenarios and their report.
  const plan = [['Price', '10'], ['Amount', '500'], ['Costs', '3200'], ['Profit', '=B1*B2-B3']];
  await t.book('Scenarios', { Plan: plan }, size);
  const box = () => page.getByRole('dialog').last();
  await open('Scenarios…');
  for (const [name, price, amount] of [['Low price', '8', '700'], ['High price', '13', '380']]) {
    await t.button('Add scenario…', box());
    await box().getByRole('textbox', { name: 'Name', exact: true }).fill(name);
    const changing = box().getByLabel('Changing cells').first();
    await changing.fill('B1:B2'); await changing.blur();
    await box().getByLabel('B1 (Price)').fill(price);
    await box().getByLabel('B2 (Amount)').fill(amount);
    if (name === 'High price') await t.saveDialog('scenario', 'A scenario with a name, two changing cells and their values', box());
    await t.button('Save', box());
  }
  await t.saveDialog('scenarios', 'The list of two scenarios, each with Show, Edit and Delete', box());
  await t.button('Report…', box());
  await box().getByLabel('Result cells').first().fill('B4');
  await t.button('Make report', box());
  await t.wait(900); await t.closeMessages(); await width('A1', 124); await t.go('A12'); await t.away();
  await t.save('report', 'The report: the current values and both scenarios side by side', { x: 0, y: 146, width: 536, height: 24 * 10 });

  // The solver: how many chairs and tables, with the wood and the hours there are.
  await t.book('Solver', { Plan: [['', 'Chairs', 'Tables', 'Used', 'There is'], ['Make', '0', '0'], ['Profit each', '45', '80', '=B2*B3+C2*C3'], ['Wood each', '5', '20', '=B2*B4+C2*C4', '400'], ['Hours each', '10', '15', '=B2*B5+C2*C5', '450']] }, size);
  await t.go('D3');
  await open('Solver…');
  const solver = t.dialog('Solver');
  await field(solver, /^By changing cells/).fill('B2:C2');
  await solver.getByRole('group', { name: 'Limit' }).getByRole('textbox', { name: 'Cells' }).fill('D4:D5');
  await solver.getByRole('group', { name: 'Limit' }).getByRole('textbox', { name: 'Limit', exact: true }).fill('E4:E5');
  await t.saveDialog('solver', 'The Solver with a target cell, two changing cells and a limit', solver);
  await t.button('Solve', solver);
  await solver.getByRole('button', { name: 'Keep solution' }).waitFor();
  await t.saveDialog('solver-result', 'The Solver has found the best answer', solver);
  await t.button('Keep solution', solver);
  await t.wait(500);
  if (await t.value('D3') !== '2200') throw new Error(`the solver gave ${await t.value('D3')}`);

  // A forecast.
  const months = Array.from({ length: 12 }, (_, i) => [`2026-${String(i + 1).padStart(2, '0')}-01`, String(100 + i * 6 + [0, 9, -7, 4, 11, -8, -3, 12, 2, -9, 7, -4][i])]);
  await t.book('Forecast', { Sales: [['Month', 'Sales'], ...months] }, { width: 1180, height: 760 });
  await t.go('A1:B13');
  await open('Forecast sheet…');
  const forecast = t.dialog('Forecast sheet');
  await t.saveDialog('forecast-dialog', 'The Forecast sheet dialog', forecast);
  await t.button('Create sheet', forecast);
  await t.wait(1500); await t.closeMessages(); await t.away();
  await width('A1:E1', 98); await t.go('A1'); await t.away();
  await t.save('forecast', 'The last known months, then the forecast with its lower and upper bound', { x: 0, y: (await page.locator('.grid-host').boundingBox()).y, width: 542, height: 24 * 17 + 1 });
  const chart = page.getByRole('region').filter({ has: page.getByRole('img', { name: /line chart/ }) });
  await page.setViewportSize({ width: 1560, height: 760 }); await t.wait(500);
  await chart.click(); for (let i = 0; i < 20; i++) { await t.press('Shift+ArrowLeft'); await t.wait(30); }
  await t.press('Escape'); await t.wait(500); await t.away();
  await t.save('forecast-chart', 'The chart of the forecast', await t.around([chart], 2));
});
