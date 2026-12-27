// Makes the pictures of /docs/tools/enter-data/. See tools.mjs.
import { capture } from './tools.mjs';

const tasks = [['Task', 'Owner', 'Status', 'Hours'], ['Write brief', 'Mia', 'Done', '4'], ['Draw plan', 'Leo', 'In progress', '6'], ['Build stand', 'Mia', 'Later', '12']];

await capture('enter-data', async (t) => {
  const { page } = t;
  await t.book('Fair', { Tasks: tasks }, { width: 760, height: 900 });
  await t.style('A1:D1', { b: true });
  await t.style('D1', { h: 'right' });

  // A list, shown as chips.
  await t.go('C2:C8');
  await t.menu('Data', 'Data validation…');
  const panel = t.panel('Data validation');
  await panel.getByRole('textbox', { name: 'Values' }).fill('To do\nIn progress\nDone');
  await panel.getByText('Show values as chips').click();
  await t.wait(300);
  await t.away();
  await t.save('list', 'The Data validation panel with a list of three values, shown as chips', await t.panelTo(panel, panel.getByRole('button', { name: 'Add rule' })));
  await t.button('Add rule', panel);
  await t.go('D2:D8');
  await t.choose(panel, 'Allow', 'Numbers');
  await panel.getByRole('textbox', { name: 'At least' }).fill('0');
  await panel.getByRole('textbox', { name: 'At most' }).fill('10');
  await t.choose(panel, 'When a value is not allowed', 'Warn, and let the person decide');
  await t.button('Add rule', panel);
  await t.button('Close Data validation', panel);
  await t.closeMessages();

  // The list of the cell, open.
  await t.go('C5');
  await t.press('Alt+ArrowDown');
  await t.save('dropdown', 'The list of allowed values open in a cell', await t.grid('D10'));
  await t.press('Escape');

  // Rings around what breaks a rule.
  await t.menu('Data', 'Circle values that are not allowed');
  await t.closeMessages();
  await t.go('A5');
  await t.away();
  await t.save('circles', 'Red rings around two values that break a rule', await t.grid('D5'));

  // The question of a rule that warns.
  await t.go('D5');
  await t.type('14');
  await t.press('Enter');
  const ask = page.getByRole('alertdialog');
  await ask.getByRole('button', { name: 'Keep the value' }).waitFor();
  await t.saveDialog('warn', 'The question Keep this value?', ask);
  await t.button('Cancel', ask);

  // AutoSum, before Enter.
  await t.book('Sales', { Sales: [['Region', 'Q1', 'Q2'], ['North', '120', '150'], ['South', '90', '110'], ['East', '75', '95']] });
  await t.style('A1:C1', { b: true });
  await t.style('B1:C1', { h: 'right' });
  await t.go('B5');
  await t.press('Alt+=');
  await t.wait(300);
  await t.away();
  await t.save('autosum', 'The formula that AutoSum writes in B5, with its cells outlined', await t.grid('D9'));
  await t.press('Escape');

  // Insert cells.
  await t.go('B3');
  await t.menu('Edit', 'Insert cells…');
  await t.saveDialog('insert', 'The Insert cells dialog', t.dialog('Insert cells'));
  await t.press('Escape');

  // Checkboxes, and a formula that counts them.
  await t.book('Packing', { Packing: [['Item', 'Packed'], ['Tent'], ['Table'], ['Banner'], ['Cables'], ['Done', '=COUNTIF(B2:B5,TRUE)']] });
  await t.style('A1:B1', { b: true });
  await t.go('B2:B5');
  await t.menu('Insert', 'Checkbox');
  await t.closeMessages();
  await t.go('B2'); await t.press(' ');
  await t.go('B4'); await t.press(' ');
  await t.go('B6');
  await t.wait(400);
  if (await t.value('B6') !== '2') throw new Error(`B6 shows ${await t.value('B6')}`);
  await t.away();
  await t.save('checkbox', 'Checkboxes in B2 to B5, two of them ticked, and their count', await t.grid('C7', { above: 32 }));
});
