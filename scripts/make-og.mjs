// Renders scripts/og.html to public/opengraph.png. Needs Playwright, which is not a dependency of the site.
// Set PLAYWRIGHT_FROM to the package.json of a project that has it (the product repository's web/package.json):
//   PLAYWRIGHT_FROM=../alephgrid/web/package.json npm run og
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT_FROM ?? '../alephgrid/web/package.json'))('@playwright/test');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(new URL('./og.html', import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('../public/opengraph.png', import.meta.url).pathname });
await browser.close();
console.log('wrote opengraph.png');
