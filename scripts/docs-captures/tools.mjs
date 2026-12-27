// Shared by the capture scripts of the pages under /docs/tools/. Each script calls `capture` with the steps of
// one page. They run in the released program, in a workbook of their own, once for each theme.
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/<page>.mjs
//
// The program listens on a port from 7941 to 7970, or on CAPTURE_PORT. CAPTURE_TO=/some/folder writes PNG files there, and leaves
// the pictures and the manifest of the site alone.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { bin, launchBrowser, openPage, version, wait, workspace } from './app.mjs';
import { record, saver } from './files.mjs';

const isFree = (port) => new Promise((done) => {
  const s = createServer();
  s.once('error', () => done(false));
  s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
});

/** Starts the program on a throwaway folder. `args` are added to its command line. */
export async function startOnPort(folder, args = []) {
  let port = Number(process.env.CAPTURE_PORT) || 7941;
  if (process.env.CAPTURE_PORT && !(await isFree(port))) throw new Error(`Port ${port} is not free.`);
  while (!(await isFree(port))) if (++port > 7970) throw new Error('No free port from 7941 to 7970.');
  const child = spawn(bin, ['--port', String(port), '--no-browser', '--unsafe-trust-loopback', '--memory-budget', '1GB', ...args], {
    cwd: folder, env: { PATH: process.env.PATH, HOME: folder }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  for (const out of [child.stdout, child.stderr]) out.on('data', (d) => { log = (log + d).slice(-20_000); });
  const url = `http://127.0.0.1:${port}`;
  const stop = () => new Promise((done) => {
    if (child.exitCode !== null || child.signalCode) return done();
    child.once('exit', done);
    child.kill('SIGTERM');
    setTimeout(() => child.kill('SIGKILL'), 5000).unref();
  });
  for (const end = Date.now() + 30_000; ;) {
    try { if ((await fetch(`${url}/api/config`)).ok) break; } catch { /* starting */ }
    if (Date.now() > end || child.exitCode !== null) { await stop(); throw new Error(`The program did not start:\n${log}`); }
    await wait(100);
  }
  return { url, stop, pid: child.pid, log: () => log };
}

/** A second connection to a workbook, to fill cells before the steps begin. */
export async function connect(url, workbook) {
  const socket = new WebSocket(`${url.replace('http', 'ws')}/ws/${workbook}`);
  const pending = new Map();
  let next = 1;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(String(data));
    if (m.event) return;
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.ok) p?.done(m.result); else p?.fail(new Error(m.error));
  };
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('No connection to the workbook.')); });
  return {
    call: (op, params = {}) => new Promise((done, fail) => { const id = next++; pending.set(id, { done, fail }); socket.send(JSON.stringify({ id, op, ...params })); }),
    close: () => socket.close(),
  };
}

const letter = (c) => (c < 26 ? '' : letter(Math.floor(c / 26) - 1)) + String.fromCharCode(65 + (c % 26));
/** "B2:D9" as numbers from 0. */
export const cells = (range) => {
  const [a, b = a] = range.split(':').map((ref) => {
    const [, l, n] = /^([A-Z]+)(\d+)$/.exec(ref);
    return { r: n - 1, c: [...l].reduce((sum, x) => sum * 26 + x.charCodeAt(0) - 64, 0) - 1 };
  });
  return { r0: a.r, c0: a.c, r1: b.r, c1: b.c, row: a.r, column: a.c, rows: b.r - a.r + 1, columns: b.c - a.c + 1 };
};

/** The tools that the steps of a page use, for one page of the browser. */
export function hands(page, app) {
  const t = { page, app, wait };
  t.press = async (...keys) => { for (const key of keys) { await page.keyboard.press(key); await wait(120); } };
  t.type = async (text, delay = 0) => { await page.keyboard.type(text, { delay }); await wait(150); };

  /** A new workbook with these sheets, open in the browser: `{ Plan: [['Price', '10'], …] }`. */
  t.book = async (name, sheets, { width = 688, height = 520, tables = {} } = {}) => {
    t.ws?.close();
    await page.setViewportSize({ width, height });
    const made = await fetch(`${app.url}/api/workbooks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
    t.id = (await made.json()).id;
    t.ws = await connect(app.url, t.id);
    let i = 0;
    for (const [sheet, rows] of Object.entries(sheets)) {
      await t.ws.call('sheet_create', { name: sheet });
      await t.fill(rows, i++);
    }
    // A Table is made by a query: `{ orders: 'SELECT …' }`. It comes on a sheet of its own.
    for (const [table, sql] of Object.entries(tables)) await t.ws.call('create_table_from_query', { name: table, sql });
    await page.goto(`${app.url}/w/${t.id}`);
    await page.locator('.grid-host').waitFor();
    await wait(900);
  };
  t.fill = (rows, sheet = 0, from = 'A1') => {
    const { row, column } = cells(from);
    const inputs = rows.flatMap((r, y) => r.map((value, x) => ({ row: row + y, column: column + x, value: String(value) })).filter((c) => c.value !== ''));
    return inputs.length ? t.ws.call('sheet_set', { sheet, inputs }) : null;
  };
  t.style = (range, style, sheet = 0) => {
    const { row, column, rows, columns } = cells(range);
    return t.ws.call('sheet_style', { sheet, area: { row, column, rows, columns }, style });
  };
  t.value = async (cell, sheet = 0) => {
    const { row, column } = cells(cell);
    const got = await t.ws.call('sheet_fetch', { sheet, row_start: row, row_count: 1, column_count: column + 1 });
    return got.rows[0]?.[column - got.column_start]?.[0] ?? '';
  };

  /** `item('What-if analysis', 'Goal seek…')`: an item of the open menu, by its name without the hint beside it. */
  t.item = async (...path) => {
    for (const [i, name] of path.entries()) {
      const box = page.locator('.menu').last();
      await box.waitFor();
      const item = await t.find(box, name);
      if (i < path.length - 1) { await item.focus(); await page.keyboard.press('ArrowRight'); await wait(200); } else await item.click();
    }
    await wait(400);
  };
  t.find = async (box, name) => {
    for (const item of await box.locator('[role^=menuitem]').all()) {
      const text = (await item.innerText()).split('\n').map((s) => s.trim());
      if (text.includes(name)) return item;
    }
    throw new Error(`No menu item ${name} in: ${(await box.innerText()).replaceAll('\n', ' | ')}`);
  };
  t.bar = (name) => page.getByRole('navigation', { name: 'Workbook menus' }).getByRole('button', { name, exact: true });
  t.menu = async (name, ...path) => { await t.bar(name).click(); await wait(200); if (path.length) await t.item(...path); };

  /** Selects cells, with the name box of the formula bar's own command, Go to. */
  t.go = async (target) => {
    await page.locator('.grid-host').focus();
    await page.keyboard.press('ControlOrMeta+g');
    const box = page.getByRole('dialog', { name: 'Go to' }).getByLabel('Cell, range or name');
    await box.fill(target);
    await box.press('Enter');
    await wait(300);
  };
  t.dialog = (name) => (name ? page.getByRole('dialog', { name }) : page.getByRole('dialog').last());
  t.button = async (name, box = page) => { await box.getByRole('button', { name, exact: true }).first().click(); await wait(400); };
  /** Chooses from a dropdown by its label. */
  t.choose = async (box, label, option) => {
    await box.getByRole('combobox', { name: label, exact: true }).click();
    await page.getByRole('option', { name: option, exact: typeof option === 'string' }).first().click();
    await wait(200);
  };
  t.panel = (name) => page.getByRole('complementary', { name });
  t.closeMessages = async () => {
    const close = page.locator('.toast-close');
    if (await close.count()) await close.first().click();
    await wait(250);
  };
  /** From the top of a side panel to the end of `last`, inside the border of the panel. */
  t.panelTo = async (panel, last, pad = 14) => {
    const p = await panel.boundingBox(), b = await last.boundingBox();
    return { x: Math.ceil(p.x) + 1, y: Math.ceil(p.y) + 1, width: Math.floor(p.width) - 2, height: Math.ceil(b.y + b.height + pad - p.y) - 1 };
  };
  /** Keeps a picture of an open window, laid out for a narrow page: it stays readable on a phone. */
  t.saveDialog = async (id, shows, dialog, width = 500) => {
    const before = page.viewportSize();
    await page.setViewportSize({ width, height: before.height });
    await t.away(); await wait(400);
    await t.save(id, shows, await t.inside(dialog));
    await page.setViewportSize(before);
    await wait(300);
  };
  t.away = () => page.mouse.move(2, 2);

  /** Inside the border of a window: the page draws its own. */
  t.inside = async (locator, trim = 1) => {
    const b = await locator.boundingBox();
    const x = Math.ceil(b.x) + trim, y = Math.ceil(b.y) + trim;
    return { x, y, width: Math.floor(b.x + b.width) - trim - x, height: Math.floor(b.y + b.height) - trim - y };
  };
  /** The part of the page from the left edge and `top` to the end of the cell `to`, or around several boxes. */
  t.around = async (locators, pad = 12) => {
    const boxes = [];
    for (const l of locators) boxes.push(await l.boundingBox());
    const { width, height } = page.viewportSize();
    const x = Math.max(0, Math.floor(Math.min(...boxes.map((b) => b.x)) - pad)), y = Math.max(0, Math.floor(Math.min(...boxes.map((b) => b.y)) - pad));
    return { x, y, width: Math.min(width, Math.ceil(Math.max(...boxes.map((b) => b.x + b.width)) + pad)) - x, height: Math.min(height, Math.ceil(Math.max(...boxes.map((b) => b.y + b.height)) + pad)) - y };
  };
  /** The grid with its headings, from its corner to the end of the cell `to`, when no row or column was resized. */
  t.grid = async (to, { above = 0, wider = 0, taller = 0 } = {}) => {
    const b = await page.locator('.grid-host').boundingBox(), { r1, c1 } = cells(to);
    return { x: b.x, y: b.y - above, width: Math.min(51 + 104 * (c1 + 1) + wider, b.width), height: Math.min(24 * (r1 + 2) + 1 + taller, b.height) + above };
  };
  return t;
}

/** The query of a Table of made-up orders: the same rows in every run. */
export const ordersQuery = (rows) => `SELECT i AS id, ['North','South','East','West'][1 + (i * 7 + i // 3) % 4] AS region,
  ['Mug','Lamp','Chair','Clock','Basket'][1 + (i * 3 + i // 4) % 5] AS item, 2025 + (i // 2) % 2 AS year,
  1 + (i * 5) % 7 AS qty, round(((i * 37) % 500 + 20) / 2.0, 2) AS amount FROM range(1, ${rows + 1}) r(i)`;

/** Runs the steps of a page once for each theme and keeps the pictures. */
export async function capture(name, steps, { args = [], themes = ['light', 'dark'] } = {}) {
  const to = process.env.CAPTURE_TO;
  if (to) mkdirSync(to, { recursive: true });
  const files = to ? null : saver({ page: `docs/tools/${name}`, script: `scripts/docs-captures/${name}.mjs`, version });
  const browser = await launchBrowser();
  try {
    for (const theme of to ? themes.slice(0, 1) : themes) {
      const work = workspace();
      let app;
      try {
        app = await startOnPort(work.demo, args);
        const page = await openPage(browser, theme, { viewport: { width: 688, height: 520 } });
        page.setDefaultTimeout(10_000);
        const t = hands(page, app);
        t.theme = theme;
        t.save = async (id, shows, clip) => {
          const png = await page.screenshot(clip ? { clip } : {});
          if (to) writeFileSync(join(to, `${name}-${id}.png`), png); else await files.still(`${id}-${theme}`, shows, png);
        };
        try { await steps(t); } catch (error) {
          if (to) writeFileSync(join(to, `${name}-FAILED.png`), await page.screenshot());
          throw error;
        }
        t.ws?.close();
        await page.context().close();
      } finally {
        await app?.stop();
        work.remove();
      }
    }
  } finally {
    await browser.close();
  }
  files?.finish();
}
export { record };
