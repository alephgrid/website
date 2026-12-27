// Makes the pictures of /docs/tools/clean-data/. See tools.mjs.
import { capture } from './tools.mjs';

await capture('clean-data', async (t) => {
  const { page } = t;
  const people = [['Name', 'City', 'Code'], ['Ada Hill', 'Oslo', 'A-100'], ['Ben Fox', 'Bergen', 'B-200'], ['Ada Hill', 'Oslo', 'A-100'], ['Cleo Day', 'Oslo', 'C-300']];
  await t.book('People', { People: people }, { width: 760, height: 760 });
  await t.style('A1:C1', { b: true });
  await t.go('A2');
  await t.menu('Data', 'Remove duplicates…');
  const repeats = t.dialog('Remove duplicates');
  await repeats.getByRole('button', { name: 'Remove 1 row' }).waitFor();
  await t.saveDialog('duplicates', 'The Remove duplicates dialog: one row will go', repeats);
  await t.press('Escape');

  await t.book('Codes', { Codes: [['Code', ''], ['OSL-2026-014'], ['BGO-2026-015'], ['OSL-2027-001']] }, { width: 760, height: 760 });
  await t.style('A1', { b: true });
  await t.go('A2:A4');
  await t.menu('Data', 'Split text to columns…');
  const split = t.dialog('Split text to columns');
  await t.choose(split, 'Split at', 'Hyphen');
  await t.wait(500);
  await t.saveDialog('split', 'The Split text to columns dialog with a preview of three parts', split);
  await t.button('Split', split);
  await t.wait(500);
  if (await t.value('C2') !== '14' && await t.value('C2') !== '014') throw new Error(`C2 is ${await t.value('C2')}`);

  await t.book('Names', { Names: [['Name', 'Sort name'], ['Ada Hill', 'Hill, Ada'], ['Ben Fox'], ['Cleo Day'], ['Dan West']] }, { width: 480, height: 430 });
  await t.style('A1:B1', { b: true });
  await t.go('B3');
  await t.press('Control+e');
  await t.wait(600);
  await t.away();
  await t.save('flash', 'Flash fill shows three names before it writes them', await t.grid('D9'));
});
