// Makes the pictures of /docs/guides/agent-fixes-a-column/ from the released program:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/agent-fixes-a-column.mjs
//
// The agent is public/samples/example-agent.mjs, which speaks MCP and has no AI in it.
import { work as run } from '../../public/samples/example-agent.mjs';
import { customers } from './customers.mjs';
import { captureGuide, tableHands } from './guide.mjs';

await captureGuide('agent-fixes-a-column', async (hands) => {
  const s = tableHands(hands);
  const { page, app, width, phone, save, go, press, menu, quiet, inside, resize, fit, expect, wait, toast, dialog } = s;
  await page.getByRole('button', { name: /^Blank workbook/ }).click();
  await page.getByRole('grid').first().waitFor();
  await wait(800);
  await menu('Data', /^Get data/);
  await dialog.locator('input[type=file]').setInputFiles({ name: 'customers.csv', mimeType: 'text/csv', buffer: Buffer.from(customers) });
  await dialog.getByRole('button', { name: 'Add to workbook' }).click();
  await toast('customers').waitFor();
  await quiet();

  // 2. The key.
  await resize(800, 700);
  await page.locator('.agent-pill').click();
  const connect = page.getByRole('dialog').filter({ hasText: 'Connect your agent' });
  await connect.getByText('Other', { exact: true }).click();
  await wait(300);
  await page.mouse.move(2, 2);
  await wait(300);
  await save('connect', 'The Connect your agent window, before a key is made', await inside(connect));
  await connect.getByRole('button', { name: 'Create key' }).click();
  await wait(600);
  const key = (await connect.innerText()).match(/agc_[^"\s]+/)[0];
  await press('Escape');
  const agent = async (task, want) => { const answer = await run(app.url, key, task); expect(task, answer.status, want); await wait(1200); return answer; };

  // 3. A small change applies at once.
  await fit(17, width);
  await go('C2');
  await agent('typo', 'applied');
  await quiet();
  await save('small', 'The corrected column with the marks of the agent', await page.screenshot());

  // 4. A bigger one waits.
  const waiting = await agent('capitals', 'waiting');
  console.log(waiting.reason);
  await quiet();
  await resize(phone ? 460 : 720, 700);
  const panel = page.getByRole('complementary', { name: 'Agent' });
  const open = async () => { if (!(await panel.isVisible())) await (phone ? menuAgent() : page.locator('.agent-pill').click()); await panel.waitFor(); await wait(500); };
  const menuAgent = async () => { await resize(800, 760); await page.locator('.agent-pill').click(); await resize(460, 760); };
  await open();
  const shoot = async (name, shows) => { await page.mouse.move(2, 2); await wait(400); await save(name, shows, await (phone ? inside(panel) : page.screenshot())); };
  await shoot('waiting', 'The change that waits, with the first cells before and after');
  await panel.getByRole('button', { name: 'Overwrite 1,879 cells' }).click();
  await toast('Overwrote 1,879 cells.').waitFor();
  await quiet();

  // 5. A deletion always waits.
  await agent('tests', 'waiting');
  await quiet();
  await open();
  await shoot('delete', 'The deletion that waits');
  await panel.getByRole('button', { name: 'Keep rows' }).click();
  await toast('Rows kept.').waitFor();
  await quiet();

  // 6. The record, after an undo.
  await panel.getByRole('button', { name: /^Undo: Write countries/ }).click();
  await toast('Undid Agent’s change').or(toast("Undid Agent's change")).waitFor();
  await wait(800);
  await quiet();
  await shoot('record', 'The list of changes; one of them is undone');
  await quiet();
  await panel.getByRole('button', { name: 'Change what agents may do here' }).click();
  await wait(500);
  await shoot('setting', 'What agents may do in this workbook');
});
