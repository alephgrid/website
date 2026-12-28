// Makes the pictures of /docs/teams/ from the released program, on a throwaway server with accounts:
//
//   ALEPHGRID_BIN=/path/to/alephgrid node scripts/docs-captures/teams.mjs
//
// The people are made up. Their passwords are random and are deleted with the server's folder.
// ONLY=light-wide makes one pass, for a look, and leaves the manifest alone.
import { randomBytes } from 'node:crypto';
import { launchBrowser, openPage, version, wait, workspace } from './app.mjs';
import { saver } from './files.mjs';
import { hands, startOnPort } from './tools.mjs';

const sizes = { wide: { suffix: '', width: 688 }, phone: { suffix: '-phone', width: 460 } };
const rows = [['Item', 'Plan', 'Actual'], ['Rent', '900', '900'], ['Food', '400', '372'], ['Travel', '150', '210'], ['Sum', '=SUM(B2:B4)', '=SUM(C2:C4)']];
const { still, finish } = saver({ page: 'docs/teams', script: 'scripts/docs-captures/teams.mjs', version });
const browser = await launchBrowser();
const only = process.env.ONLY;

/** A request of the person who is signed in on this page. */
const request = (page, method, path, body) => page.evaluate(async ([method, path, body]) => {
  const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json', 'X-Alephgrid-CSRF': '1' }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}, [method, path, body]);

/** Operations on a workbook, over a connection of the person who is signed in on this page. */
const change = (page, id, calls) => page.evaluate(([id, calls]) => new Promise((done, fail) => {
  const socket = new WebSocket(`${location.origin.replace('http', 'ws')}/ws/${id}`);
  let n = 0;
  const next = () => {
    if (n === calls.length) { socket.close(); return done(); }
    const [op, params] = calls[n++];
    socket.send(JSON.stringify({ id: n, op, ...params }));
  };
  socket.onopen = next;
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.event) return; if (m.ok) next(); else fail(new Error(m.error)); };
}), [id, calls]);

async function pass(theme, { suffix, width }) {
  const work = workspace();
  const phone = !!suffix;
  let app;
  const save = (name, shows, png) => still(`${name}${suffix}-${theme}`, shows, png);
  try {
    app = await startOnPort(work.demo, ['--auth', 'accounts']);
    const person = async () => {
      const page = await openPage(browser, theme, { viewport: { width, height: 760 } });
      page.setDefaultTimeout(15_000);
      const t = hands(page, app);
      t.shoot = async (name, shows, box) => { await t.away(); await wait(400); await save(name, shows, await page.screenshot({ clip: await t.inside(box) })); };
      return t;
    };
    const join = async (t, link, name) => {
      await t.page.goto(app.url + link);
      await t.page.getByLabel('Your name').fill(name);
      await t.page.getByLabel('Choose a password').fill(randomBytes(12).toString('hex'));
      await t.button('Create account and accept');
      await t.page.getByRole('heading', { name: 'All workbooks' }).waitFor();
    };

    // The first admin, with the code that the server prints.
    const ana = await person();
    await ana.page.goto(`${app.url}/setup`);
    await ana.page.getByLabel('Setup code').fill(app.log().match(/setup code (\S+)/)[1]);
    await ana.page.getByLabel('Your name').fill('Ana');
    await ana.page.getByLabel('Email').fill('ana@example.com');
    await ana.page.getByLabel('Password').fill(randomBytes(12).toString('hex'));
    await ana.button('Create administrator');
    await ana.page.getByRole('heading', { name: 'All workbooks' }).waitFor();
    const space = await request(ana.page, 'POST', '/api/spaces', { name: 'Sales', org: null });

    // Inviting Ben.
    await ana.page.locator('.account-btn').click();
    await ana.page.getByRole('menuitem', { name: 'People…' }).click();
    const people = ana.dialog();
    await people.getByLabel('Email to invite').fill('ben@example.com');
    await ana.choose(people, 'Space', 'Sales');
    await ana.choose(people, 'Space role', 'Editor');
    await ana.button('Invite', people);
    const link = await people.getByLabel('Invitation link').inputValue();
    await ana.shoot('invite', 'The People window after an invitation, with the link to send', people);
    await ana.press('Escape');
    const ben = await person();
    await join(ben, link.slice(app.url.length), 'Ben');
    const org = (await request(ana.page, 'GET', '/api/orgs'))[0].org.id;
    const others = {};
    for (const [name, role] of [['Carl', 'viewer'], ['Dana', 'commenter']]) {
      const { path } = await request(ana.page, 'POST', `/api/orgs/${org}/invites`, { email: `${name.toLowerCase()}@example.com`, org_role: 'member', space: space.id, space_role: role, days: 7 });
      others[name] = await person();
      await join(others[name], path, name);
    }

    // The members of the space and their roles.
    await ana.page.goto(app.url);
    await ana.page.getByRole('heading', { name: 'All workbooks' }).waitFor();
    await ana.page.setViewportSize({ width: 800, height: 900 }); // a narrow window hides the list of spaces
    await wait(500);
    await ana.page.getByRole('navigation', { name: 'Spaces' }).getByRole('button', { name: /^Sales/ }).click({ button: 'right' });
    await ana.page.getByRole('menuitem', { name: 'Members…' }).click();
    await ana.dialog().getByRole('button', { name: 'Remove Dana <dana@example.com>' }).waitFor();
    await ana.page.setViewportSize({ width, height: 900 });
    await wait(400);
    await ana.shoot('members', 'The Members window of a space, with a role for each person', ana.dialog());

    // Two people in one workbook.
    const book = await request(ana.page, 'POST', '/api/workbooks', { name: 'Budget 2027', space: space.id });
    await change(ana.page, book.id, [['sheet_create', { name: 'Budget' }],
      ['sheet_set', { sheet: 0, inputs: rows.flatMap((r, row) => r.map((value, column) => ({ row, column, value }))) }],
      ['sheet_style', { sheet: 0, area: { row: 0, column: 0, rows: 1, columns: 3 }, style: { b: true } }],
      ['sheet_style', { sheet: 0, area: { row: 0, column: 1, rows: 1, columns: 2 }, style: { h: 'right' } }]]);
    for (const t of [ana, ben]) {
      await t.page.setViewportSize({ width, height: 520 });
      await t.page.goto(`${app.url}/w/${book.id}`);
      await t.page.locator('.grid-host').waitFor();
      await wait(1000);
    }
    await ben.go('B3');
    await ben.press('F2', 'ControlOrMeta+a');
    await ben.type('500');
    await ana.go('B3');
    await ana.type('450');
    await ana.press('Enter');
    await wait(800);
    await ben.press('Enter');
    await ben.page.getByRole('button', { name: 'Overwrite' }).waitFor();
    await ben.away();
    await wait(400);
    await save('conflict', 'The window of Ben: Ana was faster, her value stands, and Overwrite is offered', await ben.page.screenshot());
    await ben.closeMessages();
    await ben.go('C4');
    await ben.type('190');
    await ben.press('Enter');
    await wait(500);

    // A comment, an answer.
    const dana = others.Dana;
    const names = {};
    for (const m of await request(ana.page, 'GET', `/api/spaces/${space.id}/members`)) names[m.user.name] = `user:${m.user.id}`;
    await change(dana.page, book.id, [['add_comment', { sheet: 0, row: 3, column: 2, text: 'Is this final? @Ben', mentions: [names.Ben] }]]);
    await change(ana.page, book.id, [['add_comment', { sheet: 0, row: 1, column: 1, text: 'The new contract starts in March.' }]]);
    await ben.page.setViewportSize({ width: 900, height: 520 });
    await wait(400);
    await ben.menu('View', 'Show comments');
    const panel = ben.panel('Comments');
    const thread = panel.getByRole('region', { name: 'Comment on C4' });
    await thread.getByPlaceholder('Reply').fill('Yes, the last ticket is paid.');
    await thread.getByRole('button', { name: 'Reply', exact: true }).click();
    await panel.getByText('the last ticket is paid').waitFor();
    await ben.go('C4');
    await ben.page.setViewportSize({ width: phone ? width : 800, height: 520 });
    await ben.away();
    await wait(600);
    if (phone) await ben.shoot('comments', 'The Comments panel with a question and its answer', panel);
    else await save('comments', 'A cell with a comment, and the Comments panel with a question and its answer', await ben.page.screenshot());

    // The history.
    await ana.page.setViewportSize({ width: 900, height: 760 });
    await wait(400);
    await ana.menu('Tools', 'Change history');
    const undo = ana.dialog().getByRole('button', { name: /^Undo edit/ }).first();
    await undo.click();
    await wait(700);
    await ana.closeMessages();
    await ana.page.setViewportSize({ width, height: 560 });
    await wait(400);
    // In a narrow window the columns of the list lie over each other, so the page shows the wide picture there too.
    if (!phone) await ana.shoot('history', 'Change history: every change, who made it, and Undo or Redo beside it', ana.dialog());
    await ana.press('Escape');

    // A link for anyone.
    await ana.page.setViewportSize({ width: 900, height: 900 });
    await ana.button('Share');
    const share = ana.dialog();
    await share.getByRole('button', { name: 'Create link' }).click();
    await share.getByLabel('New link').waitFor();
    await ana.page.setViewportSize({ width, height: 900 });
    await wait(500);
    await ana.shoot('share', 'The Share window: the people who have access, and a new link for anyone', share);
    for (const t of [ana, ben, ...Object.values(others)]) await t.page.context().close();
  } finally {
    for (const context of browser.contexts()) {
      await context.close();
    }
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
