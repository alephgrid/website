// Shared by the capture scripts: starts the released program on a throwaway folder and opens its real
// page in a browser. Nothing here reads or writes your own workbooks.
//
//   ALEPHGRID_BIN       path to the alephgrid program to capture (required)
//   ALEPHGRID_WEB_DIR   folder of its screens, for a build that does not carry them (optional)
//   ALEPHGRID_CAPTURE_AS  what the manifest records as the version, for a build made before its number
//                         was raised, such as "0.6.0 (unreleased, 25 Dec 2026)" (optional)
//   PLAYWRIGHT_FROM     package.json of a project that has Playwright, as in scripts/make-og.mjs
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const site = new URL('../../', import.meta.url).pathname;
const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_FROM ?? join(site, '../../alephgrid/web/package.json')))('@playwright/test');

export const bin = process.env.ALEPHGRID_BIN;
if (!bin) throw new Error('Set ALEPHGRID_BIN to the alephgrid program to capture.');
const webDir = process.env.ALEPHGRID_WEB_DIR ? resolve(process.env.ALEPHGRID_WEB_DIR) : null;
export const version = process.env.ALEPHGRID_CAPTURE_AS?.trim() || execFileSync(bin, ['--version'], { encoding: 'utf8' }).trim().split(' ').pop();
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// The first free port from 7901 to 7920, so a capture never meets a server on the usual port.
async function freePort() {
  for (let port = 7901; port <= 7920; port++) {
    const free = await new Promise((done) => {
      const s = createServer();
      s.once('error', () => done(false));
      s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
    });
    if (free) return port;
  }
  throw new Error('No port from 7901 to 7920 is free.');
}

/** A throwaway folder with an empty `demo` folder in it, for sample files. */
export function workspace() {
  const root = mkdtempSync(join(tmpdir(), 'alephgrid-docs-'));
  const demo = join(root, 'demo');
  mkdirSync(demo);
  return { root, demo, remove: () => rmSync(root, { recursive: true, force: true }) };
}

/** Starts the program in the demo folder, as `alephgrid <files>` would. */
export async function start({ demo, files = [] }) {
  const port = await freePort();
  // No personal settings: only PATH and an empty home. Loopback is trusted so the script's own browser may edit.
  const child = spawn(bin, ['--port', String(port), '--no-browser', '--unsafe-trust-loopback', '--memory-budget', '1GB', ...(webDir ? ['--web-dir', webDir] : []), ...files], {
    cwd: demo, env: { PATH: process.env.PATH, HOME: demo }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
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
  return { url, stop, log: () => log };
}

/** The flag makes recordings as sharp as the screenshots: without it they come at half the size. */
export const launchBrowser = () => chromium.launch({ args: ['--force-device-scale-factor=2'] });

/** A page in one theme, as a returning reader sees it: the first-run welcome is done. */
export async function openPage(browser, theme, { viewport }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: theme, locale: 'en-GB' });
  await context.addInitScript((t) => {
    localStorage.setItem('alephgrid-theme', t);
    localStorage.setItem('alephgrid-welcome-done', '1');
  }, theme);
  return context.newPage();
}
