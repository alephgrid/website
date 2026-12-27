// The documentation MCP server at /mcp. Every other address is a static file (wrangler.jsonc).
// It is public, reads only the site's own text and keeps nothing between requests.
//
// It speaks two forms of the Model Context Protocol over Streamable HTTP:
// - 2026-07-28, where every request names its version in _meta and there is no handshake:
//   https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
// - 2025-03-26 to 2025-11-25, where a client starts with initialize. No session id is given out,
//   which those versions allow, so each request is answered on its own here too.
import { ABOUT, callTool, FOLDER, tools, type About, type Read } from './docs';

type Env = {
  ASSETS: { fetch(request: Request | string): Promise<Response> };
  MCP_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
};
type Fields = Record<string, unknown>;
type Reply = { status: number; body?: Fields };

const MODERN = '2026-07-28';
const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26'];
/** The only version that has batches, and the one a request without a version header is taken for. */
const BATCHES = '2025-03-26';
const MAX_BATCH = 10;
const MAX_BODY = 64 * 1024;
const HOUR = 3_600_000;

const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;
const HEADER_MISMATCH = -32020;
const UNSUPPORTED_VERSION = -32022;

const META = 'io.modelcontextprotocol/';
const serverInfo = {
  name: 'alephgrid-docs',
  title: 'Alephgrid documentation',
  version: '1.0.0', // of this server; also in public/.well-known/mcp/docs-server.json
  websiteUrl: 'https://alephgrid.dev/docs/docs-mcp/',
};
const instructions = ({ version }: About) =>
  `The public documentation of Alephgrid, an open-source spreadsheet for large data. It covers the docs, the blog and the web pages of alephgrid.dev, and describes version ${version}. Start with search_docs, then read_page. This server only reads documentation: it cannot see or change any workbook. To work with workbooks, connect to the MCP server inside a running Alephgrid; /docs/agents-mcp/ explains how.`;

// Any website may call this server: it holds only public text, asks for no credentials and never varies its
// answers by caller, so another origin can learn nothing here that it could not read on the site itself.
const cors = { 'Access-Control-Allow-Origin': '*' };
const preflight = {
  ...cors,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers':
    'Accept, Authorization, Content-Type, Last-Event-ID, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id',
  'Access-Control-Max-Age': '86400',
};

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is string | number => typeof value === 'string' || Number.isInteger(value);

const send = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });

/** Messages are fixed texts: nothing that was sent is repeated in them. */
const failure = (code: number, message: string, id?: unknown, data?: Fields): Fields => ({
  jsonrpc: '2.0',
  ...(isId(id) ? { id } : {}),
  error: { code, message, ...(data ? { data } : {}) },
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/mcp') return env.ASSETS.fetch(request);
    try {
      return await serve(request, env);
    } catch {
      return send(500, failure(INTERNAL_ERROR, 'Internal error'));
    }
  },
};

async function serve(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (origin !== null && origin !== 'null' && !/^[a-z][a-z0-9+.-]*:\/\/[^\s/?#@]+$/i.test(origin)) {
    return send(403, failure(INVALID_REQUEST, 'Invalid Origin header'));
  }
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: preflight });
  if (request.method !== 'POST') {
    const message = 'This address is an MCP server and takes POST only. How to connect: https://alephgrid.dev/docs/docs-mcp/';
    return send(405, failure(INVALID_REQUEST, message), { Allow: 'POST, OPTIONS' });
  }
  const { success } = await env.MCP_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? '' });
  if (!success) return send(429, failure(INVALID_REQUEST, 'Too many requests. Try again in a minute.'), { 'Retry-After': '60' });
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
    return send(415, failure(INVALID_REQUEST, 'Content-Type must be application/json'));
  }

  const text = await readBody(request);
  if (text === undefined) return send(413, failure(INVALID_REQUEST, `The body may have at most ${MAX_BODY} bytes`));
  let message: unknown;
  try {
    message = JSON.parse(text);
  } catch {
    return send(400, failure(PARSE_ERROR, 'The body is not valid JSON'));
  }

  const read = reader(env);
  const about = JSON.parse(await read(ABOUT)) as About;
  if (!Array.isArray(message)) {
    const { status, body } = await handle(message, request.headers, about, read);
    return send(status, body);
  }
  if ((request.headers.get('MCP-Protocol-Version') ?? BATCHES) !== BATCHES) {
    return send(400, failure(INVALID_REQUEST, 'Send one message per request: this protocol version has no batches'));
  }
  if (message.length < 1 || message.length > MAX_BATCH) {
    return send(400, failure(INVALID_REQUEST, `A batch may have 1 to ${MAX_BATCH} messages`));
  }
  const replies: Fields[] = [];
  for (const item of message) {
    const alone = isObject(item) && item.method === 'initialize';
    const { body } = alone ? { body: failure(INVALID_REQUEST, 'initialize cannot be part of a batch', item.id) } : await handle(item, request.headers, about, read);
    if (body) replies.push(body);
  }
  return replies.length ? send(200, replies) : send(202);
}

/** The body as text, or undefined when it is too long. Stops reading at the limit. */
async function readBody(request: Request): Promise<string | undefined> {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY) return undefined;
  if (!request.body) return '';
  const decoder = new TextDecoder();
  const reader = request.body.getReader();
  let text = '';
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return undefined;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** The files of docs-index/, kept while the Worker stays in memory. A new deployment starts new Workers with their own. */
const kept = new Map<string, string>();

const reader = (env: Env): Read => async (path) => {
  const known = kept.get(path);
  if (known !== undefined) return known;
  const response = await env.ASSETS.fetch(`https://assets.local${path}`);
  if (!response.ok) throw new Error('A file of the site is missing');
  const text = await response.text();
  if (path.startsWith(FOLDER)) kept.set(path, text);
  return text;
};

/** Answers one message. A reply without a body is an accepted notification. */
async function handle(message: unknown, headers: Headers, about: About, read: Read): Promise<Reply> {
  if (!isObject(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return { status: 400, body: failure(INVALID_REQUEST, 'Not a JSON-RPC 2.0 request', isObject(message) ? message.id : undefined) };
  }
  const { method, id } = message;
  if (!('id' in message)) return { status: 202 }; // a notification; none of them changes anything here
  if (!isId(id)) return { status: 400, body: failure(INVALID_REQUEST, 'id must be a string or a whole number') };
  if (message.params !== undefined && !isObject(message.params)) {
    return { status: 400, body: failure(INVALID_PARAMS, 'params must be an object', id) };
  }
  const params = message.params ?? {};
  const fail = (status: number, code: number, text: string, data?: Fields): Reply => ({ status, body: failure(code, text, id, data) });
  const result = (value: Fields): Reply => ({ status: 200, body: { jsonrpc: '2.0', id, result: value } });

  if (method === 'initialize') {
    const asked = params.protocolVersion;
    if (typeof asked !== 'string') return fail(200, INVALID_PARAMS, 'protocolVersion is missing');
    return result({
      protocolVersion: LEGACY.includes(asked) ? asked : LEGACY[0],
      capabilities: { tools: {} },
      serverInfo,
      instructions: instructions(about),
    });
  }

  const meta = isObject(params._meta) ? params._meta : {};
  const inBody = meta[`${META}protocolVersion`];
  const inHeader = headers.get('MCP-Protocol-Version');
  if (inBody !== undefined && typeof inBody !== 'string') return fail(400, INVALID_PARAMS, 'The protocol version in _meta must be a string');
  const version = inBody ?? inHeader ?? BATCHES;
  if (version !== MODERN && !LEGACY.includes(version)) {
    const requested = /^[\w.-]{1,32}$/.test(version) ? version : 'invalid';
    return fail(400, UNSUPPORTED_VERSION, 'Unsupported protocol version', { supported: [MODERN, ...LEGACY], requested });
  }
  const modern = version === MODERN;
  if (modern && inBody === undefined) return fail(400, INVALID_PARAMS, `_meta must have ${META}protocolVersion`);
  if (modern && !isObject(meta[`${META}clientCapabilities`])) return fail(400, INVALID_PARAMS, `_meta must have ${META}clientCapabilities`);
  if (inBody !== undefined && (modern || inHeader !== null) && inHeader !== inBody) {
    return fail(400, HEADER_MISMATCH, 'Header mismatch: MCP-Protocol-Version is missing or differs from the body');
  }
  if (modern && headers.get('Mcp-Method') !== method) {
    return fail(400, HEADER_MISMATCH, 'Header mismatch: Mcp-Method is missing or differs from the body');
  }
  if (modern && method === 'tools/call' && decodeName(headers.get('Mcp-Name')) !== params.name) {
    return fail(400, HEADER_MISMATCH, 'Header mismatch: Mcp-Name is missing or differs from the body');
  }

  /** The fields that 2026-07-28 adds to every result. */
  const complete = (value: Fields, cacheable = false) =>
    result(
      modern
        ? { resultType: 'complete', ...value, ...(cacheable ? { ttlMs: HOUR, cacheScope: 'public' } : {}), _meta: { [`${META}serverInfo`]: serverInfo } }
        : value,
    );

  if (method === 'server/discover' && modern) {
    return complete({ supportedVersions: [MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: instructions(about) }, true);
  }
  if (method === 'ping' && !modern) return complete({});
  if (method === 'tools/list') {
    if (params.cursor !== undefined) return fail(modern ? 400 : 200, INVALID_PARAMS, 'Invalid cursor: the list has one page');
    return complete({ tools: tools(about) }, true);
  }
  if (method === 'tools/call') {
    const args = params.arguments ?? {};
    if (typeof params.name !== 'string' || !isObject(args)) return fail(modern ? 400 : 200, INVALID_PARAMS, 'name must be a string and arguments an object');
    const called = await callTool(about, read, params.name, args);
    return called ? complete(called) : fail(modern ? 400 : 200, INVALID_PARAMS, 'Unknown tool. Call tools/list for the names.');
  }
  return fail(modern ? 404 : 200, METHOD_NOT_FOUND, 'Method not found');
}

/** Names that are not plain ASCII arrive as =?base64?…?=. */
function decodeName(value: string | null): string | null {
  const encoded = value && /^=\?base64\?(.*)\?=$/.exec(value)?.[1];
  if (encoded === null || encoded === undefined || encoded === '') return value;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(encoded), (sign) => sign.charCodeAt(0)));
  } catch {
    return null;
  }
}
