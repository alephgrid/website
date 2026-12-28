// Makes the pictures of /docs/self-hosting/ from the released program, on a throwaway server with accounts:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/self-hosting.mjs
//
// The administrator is made up, with a random password that is deleted with the server's folder. The setup code is
// typed only after the picture is taken. ONLY=light-wide makes one pass, for a look, and leaves the manifest alone.
import { randomBytes } from 'node:crypto';
import { launchBrowser, openPage, version, wait, workspace } from './app.mjs';
import { saver } from './files.mjs';
import { startOnPort } from './tools.mjs';

const sizes = { wide: { suffix: '', width: 688 }, phone: { suffix: '-phone', width: 460 } };
const { still, finish } = saver({ page: 'docs/self-hosting', script: 'scripts/docs-captures/self-hosting.mjs', version });
const browser = await launchBrowser();
const only = process.env.ONLY;

async function pass(theme, { suffix, width }) {
  const work = workspace();
  let app;
  try {
    app = await startOnPort(work.demo, ['--auth', 'accounts']);
    const page = await openPage(browser, theme, { viewport: { width, height: 600 } });
    page.setDefaultTimeout(15_000);
    await page.goto(`${app.url}/setup`);
    await page.getByLabel('Your name').fill('Ana');
    await page.getByLabel('Email').fill('ana@example.com');
    await page.getByLabel('Password').fill(randomBytes(6).toString('hex'));
    await page.evaluate(() => document.activeElement?.blur());
    await wait(400);
    await still(`setup${suffix}-${theme}`, 'The first page of a new server: it asks for the setup code and makes the administrator', await page.screenshot());

    await page.getByLabel('Setup code').fill(app.log().match(/setup code (\S+)/)[1]);
    await page.getByRole('button', { name: 'Create administrator' }).click();
    await page.getByRole('heading', { name: 'All workbooks' }).waitFor();
    await page.context().close();
  } finally {
    for (const context of browser.contexts()) await context.close();
    await app?.stop();
    work.remove();
  }
}

try {
  for (const theme of ['light', 'dark']) for (const [size, values] of Object.entries(sizes)) if (!only || only === `${theme}-${size}`) await pass(theme, values);
} finally {
  await browser.close();
}
if (!only) finish();
