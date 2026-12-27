// A very small "agent" for the guide "Let an agent fix a column, safely". It speaks MCP to Alephgrid, as an AI agent does,
// but there is no AI in it: it runs one of three fixed tasks on the Table `customers` of your newest workbook.
//
//   node example-agent.mjs http://127.0.0.1:7878 agc_your_key typo      corrects "Germny"
//   node example-agent.mjs http://127.0.0.1:7878 agc_your_key capitals  writes every country with a capital letter
//   node example-agent.mjs http://127.0.0.1:7878 agc_your_key tests     asks to delete the test customers
//
// It needs Node.js 18 or later and no packages.
import { pathToFileURL } from 'node:url';

export async function connect(url, key) {
  let id = 0;
  const post = async (method, params) => {
    const reply = await fetch(new URL('/mcp', url), {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${key}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
    });
    const text = await reply.text();
    if (!reply.ok) throw new Error(`${reply.status}: ${text}`);
    const answer = JSON.parse(text);
    if (answer.error) throw new Error(answer.error.message);
    return answer.result;
  };
  const tool = async (name, args = {}) => (await post('tools/call', { name, arguments: args })).structuredContent;
  await post('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'example-agent', version: '1.0.0' } });
  return { tool };
}

const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);
const tasks = {
  typo: { label: 'Correct “Germny” to “Germany”', fix: (country) => (country === 'Germny' ? 'Germany' : country) },
  capitals: { label: 'Write countries with a capital letter', fix: capital },
  tests: { label: 'Delete the test customers' },
};

export async function work(url, key, name) {
  const task = tasks[name];
  if (!task) throw new Error(`Choose a task: ${Object.keys(tasks).join(', ')}`);
  const { tool } = await connect(url, key);
  // 1. Look: which workbook has the Table, and what is in it?
  const { workbooks } = await tool('list_workbooks');
  const book = workbooks.filter((w) => w.tables.some((t) => t.name === 'customers')).sort((a, b) => b.updated_ms - a.updated_ms)[0];
  if (!book) throw new Error('No workbook with a Table named customers.');
  // A range is read whole and kept for a day; the answer has its first 100 rows and a handle for the others.
  const rows = [];
  for (let from = 2; from <= 6001; from += 2000) {
    const { handle } = await tool('read_range', { workbook: book.id, sheet: 'customers', range: `B${from}:C${from + 1999}` });
    for (let offset = 0; offset < 2000; offset += 500) rows.push(...(await tool('fetch_result', { handle, offset, limit: 500 })).rows);
  }
  // 2. Change: every write says what it is for. The answer is "applied" or "waiting".
  const change = { workbook: book.id, sheet: 'customers', label: task.label, operation_id: `${name}-${Date.now()}` };
  if (name === 'tests') {
    const numbers = rows.flatMap(([person], n) => (person === 'Test Test' ? [n + 2] : []));
    // One call deletes one block of rows. The test customers are the last rows of the Table.
    return tool('delete_rows', { ...change, rows: `${numbers.at(0)}:${numbers.at(-1)}` });
  }
  const cells = rows.flatMap(([, country], n) => (task.fix(country) === country ? [] : [{ cell: `C${n + 2}`, value: task.fix(country) }]));
  return tool('write_cells', { ...change, cells });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const answer = await work(...process.argv.slice(2));
    console.log(answer.status ?? 'error', answer.reason ?? answer.error ?? '');
  } catch (error) {
    console.error(error.cause?.message ?? error.message);
    process.exitCode = 1;
  }
}
