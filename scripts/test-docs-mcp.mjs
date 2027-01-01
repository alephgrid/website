// Tests the documentation MCP server (src/worker/) on this computer. Build the site first.
// It starts the built site twice with `wrangler dev`: as configured, and as static files only. It sends the
// first what MCP clients send, and checks that every address but /mcp answers the same in both.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 4450);
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'docs-index/pages.txt'))) throw new Error('Run npm run build first');
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const { version } = read('src/data/releases.json').current;
/** Every page the server knows, with the text of its Markdown twin. */
const known = readFileSync(join(dist, 'docs-index/pages.txt'), 'utf8').split('\n').map((line) => {
  const [path, title] = JSON.parse(line);
  return { path, title, text: readFileSync(join(dist, path === '/' ? 'index.md' : `${path.slice(0, -1)}.md`), 'utf8').trim() };
});

// The computing time of a new Worker, measured in a new Node process: this file starts itself with --cpu.
// The files are in memory first, because Cloudflare does not count the wait for them. Decoding them does count.
if (process.argv.includes('--cpu')) {
  const { ABOUT, callTool, FOLDER } = await import('../src/worker/docs.ts');
  const twins = known.map(({ path }) => (path === '/' ? '/index.md' : `${path.slice(0, -1)}.md`));
  const files = new Map([...readdirSync(join(dist, FOLDER)).map((name) => FOLDER + name), ...twins].map((path) => [path, readFileSync(join(dist, path))]));
  const kept = new Map();
  const readFile = async (path) => {
    const text = kept.get(path) ?? new TextDecoder().decode(files.get(path));
    if (path.startsWith(FOLDER)) kept.set(path, text);
    return text;
  };
  const times = [];
  const long = 'table sheet function formula row column cell value number text rows data';
  for (const query of process.argv.includes('--long') ? [long] : ['xlookup several columns', 'postgres import', 'undo limit', 'SUMIFS table formula', 'pivot table print']) {
    const before = process.cpuUsage();
    await callTool(JSON.parse(await readFile(ABOUT)), readFile, 'search_docs', { query });
    const { user, system } = process.cpuUsage(before);
    times.push((user + system) / 1000);
  }
  console.log(JSON.stringify(times));
  process.exit();
}

// Starting and stopping

const scratch = mkdtempSync(join(tmpdir(), 'docs-mcp-'));
const plainConfig = join(scratch, 'wrangler.json');
writeFileSync(plainConfig, JSON.stringify({
  name: 'static-only',
  compatibility_date: '2026-10-01',
  assets: { directory: dist, not_found_handling: '404-page' },
}));

const running = [];
async function start(config, at, state) {
  const args = ['--yes', 'wrangler', 'dev', '--config', config, '--port', String(at), '--inspector-port', String(at + 2), '--ip', '127.0.0.1', '--persist-to', join(scratch, state)];
  // Its own process group, so that stopping it stops the programs it started and no others.
  const child = spawn('npx', args, { cwd: scratch, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
  let log = '';
  child.stdout.on('data', (data) => (log += data));
  child.stderr.on('data', (data) => (log += data));
  running.push(child);
  const address = `http://127.0.0.1:${at}`;
  for (let tries = 0; tries < 240; tries += 1) {
    if (child.exitCode !== null) throw new Error(`wrangler stopped:\n${log}`);
    if (/Ready on/.test(log)) return address;
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`wrangler did not start:\n${log}`);
}
function stop() {
  for (const child of running) {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      // already stopped
    }
  }
  rmSync(scratch, { recursive: true, force: true });
}

// Checks

let passed = 0;
let failed = 0;
async function check(name, test) {
  caller = `192.0.2.${(checks += 1)}`;
  try {
    await test();
    passed += 1;
    console.log(`ok    ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${name}\n      ${String(error.message).replaceAll('\n', '\n      ')}`);
  }
}

const json = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
let mcp;
/** Counts as the caller's address, so that no check uses up the allowance of another. Cloudflare sets this header itself. */
let caller = '192.0.2.0';
let checks = 0;
async function post(body, headers = {}) {
  const response = await fetch(mcp, { method: 'POST', headers: { ...json, 'CF-Connecting-IP': caller, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, headers: response.headers, text, body: text ? JSON.parse(text) : undefined };
}

// A client from before 2026-07-28, after its handshake.
let next = 0;
const legacy = (method, params, headers = { 'MCP-Protocol-Version': '2025-11-25' }) =>
  post({ jsonrpc: '2.0', id: (next += 1), method, ...(params ? { params } : {}) }, headers);
// A client of 2026-07-28. `change` and `headers` break one thing at a time.
const V = '2026-07-28';
const meta = { 'io.modelcontextprotocol/protocolVersion': V, 'io.modelcontextprotocol/clientCapabilities': {} };
const modern = (method, params = {}, headers = {}, itsMeta = meta) => {
  const all = { 'MCP-Protocol-Version': V, 'Mcp-Method': method, ...(params.name ? { 'Mcp-Name': params.name } : {}), ...headers };
  for (const key of Object.keys(all)) if (all[key] === null) delete all[key];
  return post({ jsonrpc: '2.0', id: 'm-1', method, params: { ...params, _meta: itsMeta } }, all);
};
const call = async (name, args) => {
  const { status, body } = await legacy('tools/call', { name, arguments: args });
  assert.equal(status, 200);
  assert.equal(body.result.content.length, 1);
  return { text: body.result.content[0].text, isError: body.result.isError };
};
const good = async (name, args) => {
  const { text, isError } = await call(name, args);
  assert.equal(isError, false, text);
  return text;
};
const bad = async (name, args, pattern) => {
  const { text, isError } = await call(name, args);
  assert.equal(isError, true);
  assert.match(text, pattern);
  return text;
};
const refused = ({ status, body }, wantedStatus, code) => {
  assert.equal(status, wantedStatus);
  assert.equal(body.error.code, code);
  assert.ok(!('result' in body));
};

async function handshake() {
  await check('initialize: answers with the version asked for', async () => {
    for (const protocolVersion of ['2025-11-25', '2025-06-18', '2025-03-26']) {
      const { status, headers, body } = await legacy('initialize', { protocolVersion, capabilities: {}, clientInfo: { name: 'test', version: '1' } }, {});
      assert.equal(status, 200);
      assert.equal(headers.get('content-type'), 'application/json');
      assert.equal(headers.get('mcp-session-id'), null);
      assert.equal(body.result.protocolVersion, protocolVersion);
      assert.deepEqual(body.result.capabilities, { tools: {} });
      assert.ok(body.result.instructions.includes(`version ${version}`));
    }
  });
  await check('initialize: offers the newest version with a handshake for any other', async () => {
    for (const protocolVersion of ['2024-11-05', V, '1900-01-01']) {
      const { body } = await legacy('initialize', { protocolVersion, capabilities: {}, clientInfo: { name: 'test', version: '1' } }, {});
      assert.equal(body.result.protocolVersion, '2025-11-25');
    }
    refused(await legacy('initialize', {}, {}), 200, -32602);
  });
  await check('the server gives the name and version of docs-server.json', async () => {
    const { body } = await legacy('initialize', { protocolVersion: '2025-11-25' }, {});
    const described = read('public/.well-known/mcp/docs-server.json');
    assert.equal(body.result.serverInfo.version, described.version);
    assert.equal(body.result.serverInfo.title, described.title);
    assert.equal(body.result.serverInfo.websiteUrl, described.websiteUrl);
  });
  await check('notifications: 202 without a body', async () => {
    const { status, text } = await post({ jsonrpc: '2.0', method: 'notifications/initialized' }, { 'MCP-Protocol-Version': '2025-11-25' });
    assert.equal(status, 202);
    assert.equal(text, '');
  });
  await check('ping, tools/list and an unknown method', async () => {
    assert.deepEqual((await legacy('ping')).body.result, {});
    const { result } = (await legacy('tools/list')).body;
    assert.deepEqual(result.tools.map(({ name }) => name), ['search_docs', 'read_page', 'list_pages']);
    for (const tool of result.tools) {
      assert.equal(tool.inputSchema.type, 'object');
      assert.equal(tool.annotations.readOnlyHint, true);
    }
    refused(await legacy('resources/list'), 200, -32601);
    refused(await legacy('tools/list', { cursor: 'x' }), 200, -32602);
  });
  await check('a version header the server does not know: 400', async () => {
    const reply = await legacy('tools/list', undefined, { 'MCP-Protocol-Version': '1900-01-01' });
    refused(reply, 400, -32022);
    assert.ok(reply.body.error.data.supported.includes('2025-11-25'));
  });
  await check('batches: only in 2025-03-26, up to 10', async () => {
    const ping = (id) => ({ jsonrpc: '2.0', id, method: 'ping' });
    const both = await post([ping(1), { jsonrpc: '2.0', method: 'notifications/initialized' }, ping(2)]);
    assert.deepEqual(both.body.map(({ id }) => id), [1, 2]);
    assert.equal((await post([{ jsonrpc: '2.0', method: 'notifications/initialized' }])).status, 202);
    refused(await post([ping(1)], { 'MCP-Protocol-Version': '2025-11-25' }), 400, -32600);
    refused(await post([]), 400, -32600);
    refused(await post(Array.from({ length: 11 }, (_, i) => ping(i))), 400, -32600);
    const [inside] = (await post([{ ...ping(1), method: 'initialize', params: { protocolVersion: '2025-03-26' } }])).body;
    assert.equal(inside.error.code, -32600);
  });
}

async function stateless() {
  await check(`${V}: server/discover`, async () => {
    const { status, body } = await modern('server/discover');
    assert.equal(status, 200);
    assert.equal(body.result.resultType, 'complete');
    assert.equal(body.result.supportedVersions[0], V);
    assert.equal(body.result.cacheScope, 'public');
    assert.ok(body.result.ttlMs >= 0);
    assert.equal(body.result._meta['io.modelcontextprotocol/serverInfo'].name, 'alephgrid-docs');
  });
  await check(`${V}: tools/list and tools/call without a handshake`, async () => {
    const list = (await modern('tools/list')).body.result;
    assert.equal(list.tools.length, 3);
    assert.equal(list.resultType, 'complete');
    assert.ok('ttlMs' in list && 'cacheScope' in list);
    const { result } = (await modern('tools/call', { name: 'list_pages', arguments: {} })).body;
    assert.equal(result.resultType, 'complete');
    assert.equal(result.isError, false);
    const encoded = `=?base64?${Buffer.from('list_pages').toString('base64')}?=`;
    assert.equal((await modern('tools/call', { name: 'list_pages' }, { 'Mcp-Name': encoded })).status, 200);
  });
  await check(`${V}: headers that are missing or differ from the body: 400`, async () => {
    refused(await modern('tools/list', {}, { 'MCP-Protocol-Version': null }), 400, -32020);
    refused(await modern('tools/list', {}, { 'MCP-Protocol-Version': '2025-11-25' }), 400, -32020);
    refused(await modern('tools/list', {}, { 'Mcp-Method': null }), 400, -32020);
    refused(await modern('tools/list', {}, { 'Mcp-Method': 'tools/call' }), 400, -32020);
    refused(await modern('tools/call', { name: 'list_pages' }, { 'Mcp-Name': null }), 400, -32020);
    refused(await modern('tools/call', { name: 'list_pages' }, { 'Mcp-Name': 'read_page' }), 400, -32020);
    refused(await modern('tools/call', { name: 'list_pages' }, { 'Mcp-Name': '=?base64?***?=' }), 400, -32020);
  });
  await check(`${V}: _meta that lacks a required field, and an unknown version: 400`, async () => {
    refused(await modern('tools/list', {}, {}, {}), 400, -32602);
    refused(await modern('tools/list', {}, {}, { 'io.modelcontextprotocol/protocolVersion': V }), 400, -32602);
    const future = await modern('tools/list', {}, { 'MCP-Protocol-Version': '2099-01-01' }, { ...meta, 'io.modelcontextprotocol/protocolVersion': '2099-01-01' });
    refused(future, 400, -32022);
    assert.equal(future.body.error.data.requested, '2099-01-01');
  });
  await check(`${V}: unknown methods 404, unknown tools 400`, async () => {
    for (const method of ['ping', 'resources/list', 'subscriptions/listen']) refused(await modern(method), 404, -32601);
    refused(await modern('tools/call', { name: 'nope' }), 400, -32602);
  });
}

async function theTools() {
  await check('search_docs: finds the right page first', async () => {
    for (const [query, path] of [
      ['keyboard shortcuts', '/docs/reference/keyboard/'],
      ['how do I import from Postgres', '/docs/importing-data/'],
      ['undo history limit', '/docs/teams/'],
      ['backup and restore', '/docs/operations/'],
      ['python functions', '/docs/python-functions/'],
      ['your own functions versions', '/docs/functions/'],
      ['connect claude code agent', '/docs/agents-mcp/'],
      ['1 billion rows memory', '/performance/'],
      ['checksummed binary for macOS', '/install/'],
    ]) {
      const text = await good('search_docs', { query, limit: 3 });
      const paths = [...text.matchAll(/path: (\S+)/g)].map((match) => match[1]);
      assert.equal(paths[0], path, `${query}: ${paths.join(' ')}`);
      assert.ok(paths.length <= 3);
      assert.match(text, /url: https:\/\/alephgrid\.dev\//);
      assert.match(text, /excerpt: \S/);
    }
  });
  await check('search_docs: the name of a function finds its own page first', async () => {
    const functions = known.filter(({ path }) => /^\/docs\/reference\/functions\/[^/]+\/$/.test(path) && !path.endsWith('-functions/'));
    assert.ok(functions.length >= 90);
    const wrong = [];
    for (const [i, { path, title }] of functions.entries()) {
      caller = `198.51.100.${i % 200}`; // more searches than one caller may send in a minute
      const name = title.replace(/ function$/, '');
      for (const query of [name, `${name.toLowerCase()} function`]) {
        const first = /path: (\S+)/.exec(await good('search_docs', { query, limit: 1 }))?.[1];
        if (first !== path) wrong.push(`${query}: ${first}`);
      }
    }
    assert.deepEqual(wrong, []);
  });
  await check('search_docs: input that is wrong or finds nothing', async () => {
    await bad('search_docs', {}, /query must be text/);
    await bad('search_docs', { query: 7 }, /query must be text/);
    await bad('search_docs', { query: 'x'.repeat(201) }, /query must be text/);
    await bad('search_docs', { query: '?!' }, /at least one letter/);
    await bad('search_docs', { query: 'rows', limit: 0 }, /limit must be/);
    await bad('search_docs', { query: 'rows', limit: 2.5 }, /limit must be/);
    await bad('search_docs', { query: 'rows', page: 2 }, /Unknown argument/);
    assert.match(await good('search_docs', { query: 'zzyzx' }), /Nothing found/);
    await good('search_docs', { query: '.*(+[ the' });
  });
  await check('read_page: every page, by path, Markdown address and full address', async () => {
    const teams = await good('read_page', { path: '/docs/teams/' });
    // A page longer than one part comes in parts (checked below), so compare its start then.
    const twin = readFileSync(join(dist, 'docs/teams.md'), 'utf8').trim();
    assert.ok(twin.length > 15_000 ? teams.includes(twin.slice(0, 2_000)) : teams.endsWith(twin));
    for (const path of ['docs/teams', '/docs/teams.md', 'https://alephgrid.dev/docs/teams/', 'https://www.alephgrid.dev/docs/teams?x=1']) {
      assert.equal(await good('read_page', { path }), teams, path);
    }
    assert.match(await good('read_page', { path: '/' }), /URL: https:\/\/alephgrid\.dev\/\n/);
    assert.equal(await good('read_page', { path: '/index.md' }), await good('read_page', { path: 'https://alephgrid.dev' }));
  });
  await check('read_page: a section, by id, words or address', async () => {
    const byId = await good('read_page', { path: '/docs/teams/', section: 'history-and-undo' });
    assert.match(byId, /\n\n## History and undo\n/);
    assert.ok(!byId.includes('## Accounts mode'));
    assert.equal(await good('read_page', { path: '/docs/teams/', section: 'History and undo' }), byId);
    assert.equal(await good('read_page', { path: 'https://alephgrid.dev/docs/teams/#history-and-undo' }), byId);
    await bad('read_page', { path: '/docs/teams/', section: 'nope' }, /Its sections:\n- /);
  });
  await check('read_page: the parts of a long page make the whole page', async () => {
    const long = known.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    let whole = '';
    let offset = 0;
    for (let parts = 0; parts < 20; parts += 1) {
      const text = await good('read_page', { path: long.path, offset });
      const [about, ...rest] = text.split('\n\n---\n\n');
      const part = rest.join('\n\n---\n\n');
      assert.ok(part.length <= 15_000);
      whole += part;
      const more = /and offset (\d+)/.exec(about);
      if (!more) break;
      offset = Number(more[1]);
    }
    assert.equal(whole, long.text);
    await bad('read_page', { path: long.path, offset: long.text.length }, /past the end/);
    await bad('read_page', { path: long.path, offset: -1 }, /offset must be/);
  });
  await check('read_page: only pages of this site, and nothing sent comes back', async () => {
    for (const path of [
      'https://example.com/docs/teams/', '//example.com/docs/teams/', 'http://127.0.0.1/docs/teams/', 'file:///etc/passwd', 'https://alephgrid.dev.example.com/docs/teams/',
      '/docs/<script>alert(1)</script>/', '/../../etc/passwd', '/docs-index/a.txt', '/404.html', 'constructor', 'http://[',
    ]) {
      const text = await bad('read_page', { path }, /no such page/);
      assert.ok(!/example\.com|passwd|script|127\.0/.test(text));
    }
    await bad('read_page', { path: '' }, /path must be/);
    await bad('read_page', { path: ['/docs/teams/'] }, /path must be/);
    await bad('read_page', { path: 'x'.repeat(301) }, /path must be/);
  });
  await check('list_pages: every page of the sitemap, in the groups of the sidebar', async () => {
    const all = await good('list_pages', {});
    const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf8');
    const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
    for (const path of paths.filter((path) => !/^\/blog\/(?:$|authors\/|tags\/|\d)/.test(path))) assert.ok(all.includes(`- ${path}: `), path);
    const data = await good('list_pages', { section: 'Data' });
    assert.ok(data.includes('/docs/big-tables/') && !data.includes('/docs/teams/'));
    await bad('list_pages', { section: 'Nope' }, /must be one of: Getting started/);
  });
  await check('tools/call: an unknown tool and wrong shapes are protocol errors', async () => {
    for (const params of [{ name: 'nope' }, { name: 'constructor' }, {}, { name: 'list_pages', arguments: [] }, { name: 'list_pages', arguments: 'x' }]) {
      refused(await legacy('tools/call', params), 200, -32602);
    }
  });
}

async function http() {
  await check('messages that are not JSON-RPC requests: 400', async () => {
    refused(await post('{"jsonrpc":'), 400, -32700);
    refused(await post(''), 400, -32700);
    for (const body of ['7', 'null', '{}', '{"jsonrpc":"1.0","id":1,"method":"ping"}', '{"jsonrpc":"2.0","id":null,"method":"ping"}', '{"jsonrpc":"2.0","id":1,"result":{}}']) {
      refused(await post(body), 400, -32600);
    }
    refused(await post('{"jsonrpc":"2.0","id":1,"method":"ping","params":[1]}'), 400, -32602);
  });
  await check('a body over 64 KB: 413, with and without a length', async () => {
    const big = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', params: { x: 'y'.repeat(70_000) } });
    refused(await post(big), 413, -32600);
    const status = await new Promise((done, broken) => {
      const sent = httpRequest(mcp, { method: 'POST', headers: { ...json, 'Transfer-Encoding': 'chunked' } }, (reply) => {
        reply.resume();
        done(reply.statusCode);
      });
      sent.on('error', broken);
      for (let i = 0; i < 7; i += 1) sent.write('y'.repeat(10_000));
      sent.end();
    });
    assert.equal(status, 413);
  });
  await check('a body of another type: 415', async () => {
    refused(await post('{}', { 'Content-Type': 'text/plain' }), 415, -32600);
  });
  await check('GET, HEAD, PUT and DELETE: 405', async () => {
    for (const method of ['GET', 'HEAD', 'PUT', 'DELETE']) {
      const response = await fetch(mcp, { method, headers: { Accept: 'text/event-stream' } });
      await response.arrayBuffer();
      assert.equal(response.status, 405, method);
      assert.equal(response.headers.get('allow'), 'POST, OPTIONS');
    }
  });
  await check('web pages of any origin may call it; a malformed origin gets 403', async () => {
    const before = await fetch(mcp, { method: 'OPTIONS', headers: { Origin: 'https://example.com', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,mcp-protocol-version,mcp-method,mcp-name' } });
    assert.equal(before.status, 204);
    assert.equal(before.headers.get('access-control-allow-origin'), '*');
    for (const name of ['Content-Type', 'MCP-Protocol-Version', 'Mcp-Method', 'Mcp-Name']) assert.ok(before.headers.get('access-control-allow-headers').includes(name));
    const ping = { jsonrpc: '2.0', id: 1, method: 'ping' };
    for (const Origin of ['https://example.com', 'http://localhost:6274', 'null']) {
      const { status, headers } = await post(ping, { Origin });
      assert.equal(status, 200, Origin);
      assert.equal(headers.get('access-control-allow-origin'), '*');
      assert.equal(headers.get('access-control-allow-credentials'), null);
    }
    refused(await post(ping, { Origin: 'not an origin' }), 403, -32600);
  });
}

/** Status, headers and body of an answer, without what differs between any two requests. */
async function seen(url, options) {
  const response = await fetch(url, { redirect: 'manual', ...options });
  const headers = Object.fromEntries([...response.headers].filter(([name]) => !['date', 'cf-ray', 'connection', 'keep-alive'].includes(name)));
  return { status: response.status, headers, body: Buffer.from(await response.arrayBuffer()).toString('base64') };
}

async function unchanged(withServer, without) {
  const paths = [
    ...known.flatMap(({ path }) => [path, path === '/' ? '/index.md' : `${path.slice(0, -1)}.md`]),
    '/blog/', '/blog.md', '/blog/rss.xml', '/docs/teams', '/docs/teams/index.html', '/index.html', '/docs/', '/docs', '/404', '/404.html', '/_headers',
    '/llms.txt', '/llms-full.txt', '/llms-small.txt', '/robots.txt', '/sitemap-index.xml', '/sitemap-0.xml', '/favicon.svg', '/opengraph.png', '/samples/orders.csv',
    '/.well-known/mcp.json', '/.well-known/mcp/server.json', '/.well-known/mcp/docs-server.json', '/docs-index/about.json', '/docs-index/pages.txt', '/docs-index/a.txt', '/docs-index/', '/docs-index.json', '/pagefind/pagefind.js',
    '/install.sh', '/no-such-page', '/no-such-page/', '/docs/no-such-page/', '/no-such.js', '/mcp/', '/mcp/x', '/mcpx', '/MCP', '/docs/teams/?a=1', '/%6dcp2', '//docs/teams/',
    ...[...readFileSync(join(dist, 'index.html'), 'utf8').matchAll(/(?:href|src)="(\/_astro\/[^"]+)"/g)].map((match) => match[1]),
  ];
  const kinds = [
    ['GET', {}],
    ['GET from a browser', { headers: { 'Sec-Fetch-Mode': 'navigate', Accept: 'text/html' } }],
    ['HEAD', { method: 'HEAD' }],
    ['POST', { method: 'POST', body: 'x' }],
  ];
  for (const [kind, options] of kinds) {
    await check(`${kind}: ${paths.length} other addresses answer the same with and without the server`, async () => {
      const different = [];
      for (const path of paths) {
        const [a, b] = await Promise.all([seen(withServer + path, options), seen(without + path, options)]);
        try {
          assert.deepEqual(a, b);
        } catch {
          different.push(`${path}: ${a.status} ${JSON.stringify(a.headers)} instead of ${b.status} ${JSON.stringify(b.headers)}`);
        }
      }
      assert.deepEqual(different, []);
    });
  }
  await check('the 404 page and the headers of the twins are there', async () => {
    const missing = await fetch(`${withServer}/no-such-page`);
    assert.equal(missing.status, 404);
    assert.equal(await missing.text(), readFileSync(join(dist, '404.html'), 'utf8'));
    const twin = await fetch(`${withServer}/docs/teams.md`);
    assert.equal(twin.headers.get('content-type'), 'text/markdown; charset=utf-8');
    assert.equal(twin.headers.get('link'), '<https://alephgrid.dev/docs/teams/>; rel="canonical"');
  });
  await check('the installer is served as text, for the version of the data', async () => {
    const script = await fetch(`${withServer}/install.sh`);
    assert.equal(script.status, 200);
    assert.equal(script.headers.get('content-type'), 'text/plain; charset=utf-8');
    assert.equal(script.headers.get('x-content-type-options'), 'nosniff');
    assert.ok((await script.text()).includes(`\nversion='${version}'\n`));
  });
}

async function computing() {
  await check('the first search of a new Worker needs little computing time', () => {
    // 10 ms is all that Cloudflare's free plan allows. The middle of five runs, as other work on the computer disturbs one.
    for (const kind of ['usual', 'long']) {
      const runs = Array.from({ length: 5 }, () => JSON.parse(execFileSync(process.execPath, ['--no-warnings', fileURLToPath(import.meta.url), '--cpu', `--${kind}`], { encoding: 'utf8' }))[0]);
      runs.sort((a, b) => a - b);
      console.log(`      ${kind} query: ${runs.join(', ')} ms`);
      assert.ok(runs[2] < 8, `${runs[2]} ms`);
    }
  });
}

async function limit() {
  await check('more than 120 requests in a minute: 429', async () => {
    const ping = { jsonrpc: '2.0', id: 1, method: 'ping' };
    let reply;
    let answered = 0;
    for (; answered < 130; answered += 1) {
      reply = await post(ping);
      if (reply.status === 429) break;
    }
    assert.equal(answered, 120);
    refused(reply, 429, -32600);
    assert.equal(reply.headers.get('retry-after'), '60');
    assert.equal((await post(ping, { 'CF-Connecting-IP': '198.51.100.1' })).status, 200);
  });
}

try {
  const site = await start(join(root, 'wrangler.jsonc'), port, 'site');
  const plain = await start(plainConfig, port + 1, 'plain');
  mcp = `${site}/mcp`;
  await http();
  await handshake();
  await stateless();
  await theTools();
  await unchanged(site, plain);
  await limit();
  await computing();
} finally {
  stop();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
