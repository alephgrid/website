// Makes the pictures of /docs/tools/format-cells/. See tools.mjs.
import { capture } from './tools.mjs';

const budget = [['Item', 'Plan', 'Actual', 'Left'], ['Rent', '1200', '1200', '=B2-C2'], ['Food', '450', '512.4', '=B3-C3'], ['Travel', '290', '180.5', '=B4-C4'], ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)']];

await capture('format-cells', async (t) => {
  const { page } = t;
  await t.book('Budget', { March: budget }, { width: 760, height: 760 });

  // The number format, with a preview of the active cell.
  await t.go('D3:D5');
  await t.press('ControlOrMeta+1');
  const format = t.dialog('Format cells');
  await format.getByText('Currency', { exact: true }).click();
  await t.wait(200);
  await format.getByRole('combobox', { name: 'Negative numbers' }).click();
  const red = page.getByRole('option').last();
  await red.click();
  await t.wait(500);
  await t.saveDialog('number', 'The Number tab of Format cells, with a preview of the active cell', format, 760);
  await t.button('Cancel', format);

  // Formats of the whole budget, then a border from the dialog.
  await t.go('B2:D5'); await t.press('ControlOrMeta+1');
  await format.getByText('Currency', { exact: true }).click();
  await format.getByRole('combobox', { name: 'Negative numbers' }).click();
  await page.getByRole('option').last().click();
  await t.button('Apply', format);
  await t.go('A5:D5'); await t.press('ControlOrMeta+1');
  await format.getByRole('tab', { name: 'Border' }).click();
  await format.getByRole('radio', { name: 'Double' }).click();
  await t.button('Top border', format);
  await t.saveDialog('border', 'The Border tab of Format cells, with a double line on the top edge', format);
  await t.button('Apply', format);
  await t.go('A1:D1'); await t.press('ControlOrMeta+1');
  await format.getByRole('tab', { name: 'Fill' }).click();
  await t.button('Light green', format);
  await format.getByRole('tab', { name: 'Font' }).click();
  await format.getByText('Bold', { exact: true }).click();
  await t.button('Apply', format);
  await t.style('B1:D1', { h: 'right' });
  await t.style('A5:D5', { b: true });
  await t.go('A8'); await t.closeMessages(); await t.away();
  await t.save('result', 'The budget with a filled header, currency and a double line over the total', await t.grid('D6'));

  // Cell styles.
  await t.menu('Format', 'Cell styles…');
  await t.saveDialog('styles', 'The Cell styles dialog', t.dialog('Cell styles'));
  await t.press('Escape');

});
