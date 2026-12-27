// What the capture scripts of the later pages share: the passes over the two themes and the two widths,
// and the hands on the app (menus, keys, cells). getting-started.mjs explains the widths.
import { launchBrowser, openPage, start, version, wait, workspace } from './app.mjs';
import { saver } from './files.mjs';

const sizes = {
  wide: { suffix: '', width: 688 },
  phone: { suffix: '-phone', width: 460 },
};

/** Runs `steps` once for each theme and width, then writes the page's part of the manifest.
 *  ONLY=light-wide makes one pass, for a look, and leaves the manifest alone. */
export async function capturePage(name, steps) {
  const { still, finish } = saver({ page: `docs/${name}`, script: `scripts/docs-captures/${name}.mjs`, version });
  const only = process.env.ONLY;
  const browser = await launchBrowser();
  try {
    for (const theme of ['light', 'dark']) {
      for (const [size, { suffix, width }] of Object.entries(sizes)) {
        if (only && only !== `${theme}-${size}`) continue;
        const work = workspace();
        let app;
        try {
          app = await start(work);
          const page = await openPage(browser, theme, { viewport: { width, height: 700 } });
          page.setDefaultTimeout(20_000);
          await page.goto(app.url);
          await page.getByText('No workbooks yet').waitFor();
          await steps(hands({ page, app, width, phone: !!suffix, save: (n, shows, buffer) => still(`${n}${suffix}-${theme}`, shows, buffer) }));
          await page.context().close();
        } finally {
          await app?.stop();
          work.remove();
        }
      }
    }
  } finally {
    await browser.close();
  }
  if (!only) finish();
}

function hands({ page, app, width, phone, save }) {
  const grid = page.locator('.grid-host').first();
  const field = page.getByRole('combobox', { name: 'Cell value or formula' });
  const resize = async (w, height) => { await page.setViewportSize({ width: w, height }); await wait(500); };
  const press = async (...keys) => { for (const key of keys) { await page.keyboard.press(key); await wait(120); } };
  const type = async (text) => { await page.keyboard.type(text, { delay: 15 }); await wait(120); };
  const go = async (cell) => { await grid.focus(); await press('ControlOrMeta+g'); await type(cell); await press('Enter'); await wait(300); };
  // A menu, then the items on the way. In a narrow window the menus are under Menu.
  const menu = async (name, ...items) => {
    const under = page.getByRole('button', { name: 'Menu', exact: true });
    const narrow = await under.isVisible();
    if (narrow) await under.click();
    await (narrow ? page.getByRole('menuitem', { name, exact: true }) : page.getByRole('navigation', { name: 'Workbook menus' }).getByRole('button', { name, exact: true })).click();
    for (const item of items) await page.getByRole('menuitem', { name: item }).click();
    await wait(400);
  };
  // Closes the messages at the bottom, and takes the pointer off the page.
  const quiet = async () => {
    for (let n = 0; n < 4; n++) {
      const close = page.getByRole('status').getByRole('button', { name: 'Close' });
      if (!(await close.count())) break;
      await close.first().click().catch(() => {});
      await wait(200);
    }
    await page.mouse.move(2, 2);
    await wait(400);
  };
  const clip = (x, y, w, h) => page.screenshot({ clip: { x, y, width: w, height: h } });
  // Inside the border of a window or a panel: the page draws its own.
  const inside = async (locator) => {
    const box = await locator.boundingBox();
    const left = Math.ceil(box.x) + 1, top = Math.ceil(box.y) + 1;
    return clip(left, top, Math.floor(box.x + box.width) - 1 - left, Math.floor(box.y + box.height) - 1 - top);
  };
  // A window height that ends the grid on a whole row of 24 px: `rows` rows under the letters, then the bar.
  const fit = async (rows, w = width) => {
    await resize(w, 700);
    await resize(w, Math.round((await grid.boundingBox()).y) + 27 + rows * 24 + 32 + 1);
  };
  const drop = async (bytes, name) => {
    const dataTransfer = await page.evaluateHandle(([b, n]) => {
      const d = new DataTransfer();
      d.items.add(new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], n));
      return d;
    }, [Buffer.from(bytes).toString('base64'), name]);
    for (const event of ['dragenter', 'dragover', 'drop']) await page.dispatchEvent('main', event, { dataTransfer });
  };
  // orders.csv as a table in a new workbook.
  const orders = async (sample) => {
    await page.goto(app.url);
    await wait(500);
    await drop(sample, 'orders.csv');
    const dialog = page.getByRole('dialog', { name: 'Get data' });
    await dialog.locator('tbody tr').first().getByText('252.00', { exact: true }).waitFor();
    await dialog.getByRole('button', { name: 'Add to workbook' }).click();
    await page.getByText('24,000 rows imported').waitFor();
    await quiet();
  };
  const template = async (title) => {
    await page.goto(app.url);
    await page.getByRole('button', { name: /From template/ }).click();
    await page.getByRole('dialog').getByText(title, { exact: true }).click();
    await page.getByRole('grid').first().waitFor();
    await wait(1500);
    await quiet();
  };
  // Throws when the page would state something the app does not show.
  const expect = (what, got, want) => { if (got !== want) throw new Error(`${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); };
  return { page, app, width, phone, save, grid, field, resize, press, type, go, menu, quiet, clip, inside, fit, drop, orders, template, expect, wait };
}
