// Makes the pictures of /docs/guides/clean-a-big-file/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/clean-a-big-file.mjs
//
// It goes through the steps of the guide on the 2,000,000 rows that public/samples/make-big-orders.awk
// writes, in a temporary folder, and prints how long the slow steps took.
import { execFileSync } from 'node:child_process';
import { openSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { captureGuide, tableHands } from './guide.mjs';

const file = join(tmpdir(), 'big_orders.csv');
execFileSync('awk', ['-f', new URL('../../public/samples/make-big-orders.awk', import.meta.url).pathname], { stdio: ['ignore', openSync(file, 'w'), 'inherit'] });

try {
  await captureGuide('clean-a-big-file', async (hands) => {
    const s = tableHands(hands);
    const { page, width, phone, save, go, press, type, menu, quiet, inside, resize, fit, expect, wait, time, toast, dialog } = s;
    const count = page.locator('.row-count-text');

    // 2. Open the file. First the wrong way: amount as a number.
    await page.getByRole('button', { name: /^Blank workbook/ }).click();
    await page.getByRole('grid').first().waitFor();
    await wait(800);
    await resize(phone ? 492 : 720, 900);
    await menu('Data', /^Get data/);
    const type_ = dialog.getByRole('combobox', { name: 'Type of amount' });
    await time('upload and preview', () => dialog.locator('input[type=file]').setInputFiles(file), type_);
    expect('the type of amount', (await type_.innerText()).trim(), 'Text');
    await wait(500);
    await s.fitReview(phone ? 492 : 720);
    if (phone) await dialog.getByRole('columnheader').last().evaluate((el) => el.scrollIntoView({ inline: 'end', block: 'nearest' }));
    await page.mouse.move(2, 2);
    await wait(300);
    await save('open', 'The Get data window with big_orders.csv: amount was read as Text', await inside(dialog));
    await s.choose(dialog, 'Type of amount', 'Number');
    await dialog.getByRole('button', { name: 'Add to workbook' }).click();
    await dialog.getByText('“n/a” in amount cannot be read as “Number”. Choose another type, or fix the file.').waitFor();
    // This button reads the column as text and adds the file at once.
    await time('import', () => dialog.getByRole('button', { name: 'Read “amount” as Text' }).click(), count.filter({ hasText: '2,000,500 rows' }));
    await wait(500);
    await quiet();

    // 3. Look before you change: the profile, then the values of region.
    const pane = page.locator('.analyze-pane');
    // The result alone: the pane beside it is wide, and in a narrow window it covers the result.
    const profile = async (name, shows) => {
      await resize(phone ? 820 : 1048, 800);
      await go('A2');
      await menu('Data', /^Analyze/);
      await pane.waitFor();
      await s.choose(pane, 'Analysis kind', 'Profile columns');
      await time(`profile (${name})`, () => pane.getByRole('button', { name: 'Run', exact: true }).click(), page.getByText('duplicate_non_null'));
      await wait(600);
      await quiet();
      const table = page.locator('.analyze-results table');
      console.log((await table.innerText()).replaceAll('\t', ' '));
      const box = await table.boundingBox(), whole = await page.locator('.analyze-results').boundingBox();
      await save(name, shows, await s.clip(Math.ceil(whole.x), Math.floor(box.y), Math.floor(whole.width), Math.ceil(box.height) + 8));
      await page.getByRole('button', { name: 'Close Analyze' }).click();
      await resize(width, 700);
    };
    await profile('profile', 'The profile of the columns before the cleaning');
    await fit(24);
    await go('C2');
    await press('Alt+ArrowDown');
    await page.getByText('10 values in 2,000,500 rows').waitFor();
    await wait(600);
    await page.mouse.move(2, 2);
    await save('values', 'The filter of the region column, with the wrong spellings and their counts', await page.screenshot());
    await press('Escape');

    // 4. Rows written twice.
    await go('A2');
    const twice = page.getByRole('dialog').filter({ hasText: 'Remove duplicates' });
    await time('count duplicates', () => menu('Data', /^Remove duplicates/), twice.getByText('500 of 2,000,500 records will be removed.'));
    await wait(500);
    await page.mouse.move(2, 2);
    await save('duplicates', 'The Remove duplicates window: 500 records will be removed', await inside(twice));
    await time('remove duplicates', () => twice.getByRole('button', { name: 'Remove 500 records' }).click(), toast('500 records removed, 2,000,000 left.'));
    await quiet();

    // 5. One wrong spelling.
    await go('C2');
    await menu('Edit', /^Find and replace/);
    await type('Nroth');
    await page.getByPlaceholder('Replace with').fill('North');
    await page.getByText('400 matches').waitFor();
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await page.getByText('The first 50 of 400 changes').waitFor();
    await time('replace', () => page.getByRole('button', { name: 'Replace all' }).click(), toast('Replaced 400 cells.'));
    await press('Escape');
    await quiet();

    // 6. Spaces, small letters and empty cells: one formula.
    await resize(phone ? width : 688, 700);
    await go('G2');
    await type('=IF(TRIM([@region])="","unknown",UPPER(LEFT(TRIM([@region]),1))&LOWER(MID(TRIM([@region]),2,20)))');
    await time('add the region column', () => press('Enter'), toast('column_7 added to 2,000,000 rows.'));
    await toast('column_7').getByRole('button', { name: 'Rename' }).click();
    await wait(300);
    await press('ControlOrMeta+a');
    await type('clean_region');
    await press('Enter');
    await wait(800);
    await quiet();
    await fit(14);
    await go('G2');
    await quiet();
    await save('region', 'The calculated column clean_region beside region', await page.screenshot());

    // 7. Text to numbers, then the amounts that are too high.
    await go('H2');
    await type('=IFERROR([@amount]*1,"")');
    await press('Enter');
    await toast('column_8 added to 2,000,000 rows.').waitFor();
    await toast('column_8').getByRole('button', { name: 'Rename' }).click();
    await wait(300);
    await press('ControlOrMeta+a');
    await type('clean_amount');
    await press('Enter');
    await wait(800);
    await quiet();
    await resize(phone ? width : 688, 900);
    await go('H2');
    await press('Alt+ArrowDown');
    await page.getByText('60 values in 2,000,000 rows').waitFor();
    await page.getByRole('combobox').filter({ hasText: 'No condition' }).click();
    await page.getByRole('option', { name: 'is greater than', exact: true }).click();
    await page.getByPlaceholder('Value').last().fill('5000');
    await time('filter', () => page.getByRole('button', { name: 'Apply' }).click(), count.filter({ hasText: '8 of 2,000,000 rows' }));
    await wait(500);
    await fit(10);
    await quiet();
    await save('outliers', 'The eight rows with an amount above 5,000', await page.screenshot());
    await page.getByRole('button', { name: 'Clear filter' }).click();
    await count.filter({ hasText: /^2,000,000 rows/ }).waitFor({ state: 'attached' }); // a phone hides the count
    await go('H2');
    await type('=IFERROR(IF([@amount]*1>5000,[@amount]/1000,[@amount]*1),"")');
    await time('change the formula', () => press('Enter'), toast('clean_amount updated in all 2,000,000 rows.'));
    await quiet();

    // 8. Keep the clean columns only.
    for (const [header, name] of [['G1', 'clean_region'], ['H1', 'clean_amount']]) {
      await time(`${name} to values`, () => s.columnMenu(header, 'Convert to values'), toast(`${name} holds values now`));
      await quiet();
    }
    for (const header of ['F1', 'C1']) {
      await s.columnMenu(header, 'Delete column');
      await page.getByRole('button', { name: 'Delete', exact: true }).last().click();
      await wait(1500);
    }
    await s.rename('E1', 'region');
    await s.rename('F1', 'amount');
    await quiet();

    await fit(14);
    await go(phone ? 'F2' : 'A2');
    await quiet();
    await save('clean', 'The clean table: 2,000,000 rows, regions in one spelling, amounts as numbers', await page.screenshot());

    // 9. Check, and 10. export.
    await profile('check', 'The profile of the columns after the cleaning');
    for (const format of [/^Parquet/, /^CSV$/]) {
      await go('A2');
      const from = Date.now();
      const download = page.waitForEvent('download', { timeout: 120_000 });
      await menu('File', /^Export/, format);
      const got = await download;
      await got.path();
      s.times[`export ${got.suggestedFilename()}`] = +((Date.now() - from) / 1000).toFixed(1);
      await got.delete();
      await quiet();
    }
    console.log(JSON.stringify(s.times, null, 1));
  });
} finally {
  rmSync(file, { force: true });
}
