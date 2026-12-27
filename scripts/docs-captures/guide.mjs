// What the capture scripts of the guides share. It is session.mjs with three additions: the program can be
// started with more flags, a script can use its server directly (an agent does), and the ports are other ones,
// so that a guide can be captured while the pictures of another page are made.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { bin, launchBrowser, openPage, version, wait, workspace } from './app.mjs';
import { record, saver } from './files.mjs';

const sizes = {
  wide: { suffix: '', width: 688 },
  phone: { suffix: '-phone', width: 460 },
};

/** A file of public/samples/, as the reader downloads it. */
export const sample = (name) => readFileSync(new URL(`../../public/samples/${name}`, import.meta.url));

async function freePort() {
  for (let port = 7971; port <= 7989; port++) {
    const free = await new Promise((done) => {
      const s = createServer();
      s.once('error', () => done(false));
      s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
    });
    if (free) return port;
  }
  throw new Error('No port from 7971 to 7989 is free.');
}

/** Starts the program in the demo folder, with `args` after the flags that every capture uses. `plain` leaves
 *  out the flag that trusts every browser: a database on this computer can be reached only then. The page must
 *  then be opened at `launchUrl()`, as `alephgrid open` does. */
export async function startWith({ demo, args = [], plain = false }) {
  const port = await freePort();
  const child = spawn(bin, ['--port', String(port), '--no-browser', ...(plain ? [] : ['--unsafe-trust-loopback']), '--memory-budget', '1GB', ...args], {
    cwd: demo, env: { PATH: process.env.PATH, HOME: demo }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const stop = () => new Promise((done) => {
    if (child.exitCode !== null || child.signalCode) return done();
    child.once('exit', done);
    child.kill('SIGTERM');
    setTimeout(() => child.kill('SIGKILL'), 5000).unref();
  });
  const url = `http://127.0.0.1:${port}`;
  for (const end = Date.now() + 60_000; ;) {
    try { if ((await fetch(`${url}/api/config`)).ok) break; } catch { /* starting */ }
    if (Date.now() > end || child.exitCode !== null) { await stop(); throw new Error(`The program did not start:\n${log}`); }
    await wait(100);
  }
  const launchUrl = () => {
    const page = execFileSync(bin, ['open', '--data-dir', `${demo}/alephgrid-data`, '--print'], { encoding: 'utf8' }).trim();
    return readFileSync(page, 'utf8').match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&');
  };
  return { url, pid: child.pid, stop, launchUrl, log: () => log };
}

/** Runs `steps` once for each theme and width, then writes the guide's part of the manifest.
 *  ONLY=light-wide makes one pass, for a look, and leaves the manifest alone. */
export async function captureGuide(name, steps, { args = [], prepare, plain = false } = {}) {
  const files = saver({ page: `docs/guides/${name}`, script: `scripts/docs-captures/${name}.mjs`, version });
  const only = process.env.ONLY;
  const browser = await launchBrowser();
  try {
    for (const theme of ['light', 'dark']) {
      for (const [size, { suffix, width }] of Object.entries(sizes)) {
        if (only && only !== `${theme}-${size}`) continue;
        const work = workspace();
        let app;
        try {
          await prepare?.(work);
          app = await startWith({ ...work, args, plain });
          const page = await openPage(browser, theme, { viewport: { width, height: 700 } });
          page.setDefaultTimeout(20_000);
          await page.goto(plain ? app.launchUrl() : app.url);
          await page.getByText('No workbooks yet').waitFor();
          const save = (n, shows, buffer) => files.still(`${n}${suffix}-${theme}`, shows, buffer);
          const film = (n, shows, index, last) => files.clip(`${n}${suffix}-${theme}`, shows, index, last);
          await steps(guideHands({ page, app, width, phone: !!suffix, save, film, work }));
          await page.context().close();
        } catch (error) {
          for (const context of browser.contexts()) for (const p of context.pages()) await p.screenshot({ path: `${process.env.TMPDIR ?? '/tmp'}/failed.png` }).catch(() => {});
          throw error;
        } finally {
          await app?.stop();
          work.remove();
        }
      }
    }
  } finally {
    await browser.close();
  }
  if (!only) files.finish();
}

export function guideHands({ page, app, width, phone, save, film, work }) {
  const grid = page.locator('.grid-host').first();
  const resize = async (w, height) => { await page.setViewportSize({ width: w, height }); await wait(500); };
  const press = async (...keys) => { for (const key of keys) { await page.keyboard.press(key); await wait(120); } };
  const type = async (text, delay = 15) => { await page.keyboard.type(text, { delay }); await wait(120); };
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
  const inside = async (locator, until) => {
    const box = await locator.boundingBox();
    const left = Math.ceil(box.x) + 1, top = Math.ceil(box.y) + 1;
    const end = until ? Math.min(box.y + box.height, until) : box.y + box.height;
    return clip(left, top, Math.floor(box.x + box.width) - 1 - left, Math.floor(end) - 1 - top);
  };
  // A window height that ends the grid on a whole row of 24 px: `rows` rows under the letters, then the bar.
  const fit = async (rows, w = width) => {
    await resize(w, 700);
    await resize(w, Math.round((await grid.boundingBox()).y) + 27 + rows * 24 + 32 + 1);
  };
  const drop = async (bytes, name, target = 'main') => {
    const dataTransfer = await page.evaluateHandle(([b, n]) => {
      const d = new DataTransfer();
      d.items.add(new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], n));
      return d;
    }, [Buffer.from(bytes).toString('base64'), name]);
    for (const event of ['dragenter', 'dragover', 'drop']) await page.dispatchEvent(target, event, { dataTransfer });
  };
  // Throws when the page would state something the app does not show.
  const expect = (what, got, want) => { if (got !== want) throw new Error(`${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); };
  return { page, app, width, phone, save, film, record: () => record(page, work.root), work, grid, resize, press, type, go, menu, quiet, clip, inside, fit, drop, expect, wait };
}

/** Hands for Tables, on top of guideHands: the menu of a column, the message at the bottom, the Get data window. */
export function tableHands(s) {
  const { page, go, press, type, wait, quiet, menu } = s;
  const times = {};
  /** How long a step took, in seconds, from here until `done` is there. */
  const time = async (what, act, done) => {
    const from = Date.now();
    await act();
    await done.waitFor({ timeout: 180_000 });
    times[what] = +((Date.now() - from) / 1000).toFixed(1);
  };
  const toast = (text) => page.locator('.toast').filter({ hasText: text });
  // The menu of a column, opened on its header with the keyboard: `columnMenu('C1', 'Delete column')`.
  const columnMenu = async (header, item) => {
    await go(header);
    await press('Shift+F10');
    await wait(300);
    await page.getByRole('menu').last().getByRole('menuitem', { name: item, exact: typeof item === 'string' }).click();
    await wait(300);
  };
  const rename = async (header, name) => {
    await columnMenu(header, /^Rename/);
    await press('ControlOrMeta+a');
    await type(name);
    await press('Enter');
    await wait(700);
  };
  const choose = async (scope, name, option) => {
    await scope.getByRole('combobox', { name, exact: true }).click();
    await wait(200);
    await page.getByRole('option', { name: option, exact: true }).click();
    await wait(300);
  };
  const dialog = page.getByRole('dialog', { name: 'Get data' });
  // The window height at which the Get data window ends just after a whole row.
  const fitReview = async (width, from = 700, to = 800) => {
    let best = { rest: Infinity };
    for (let height = from; height <= to; height += 4) {
      await page.setViewportSize({ width, height });
      const rest = await dialog.evaluate((d) => {
        const end = d.querySelector('.gd-pane').getBoundingClientRect().bottom;
        return Math.min(...[...d.querySelectorAll('tbody tr')].map((r) => end - r.getBoundingClientRect().bottom).filter((n) => n >= 0));
      });
      if (rest < best.rest) best = { rest, height };
    }
    await s.resize(width, best.height);
  };
  return { ...s, times, time, toast, columnMenu, rename, choose, dialog, fitReview, quiet, menu };
}
