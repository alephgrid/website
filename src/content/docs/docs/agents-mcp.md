---
title: Agents over MCP
description: Connect an AI agent that reads and edits workbooks. Small changes that can be undone apply at once; everything else waits for a person.
---

Alephgrid lets an AI agent read and change workbooks through the
[Model Context Protocol](https://modelcontextprotocol.io). Agents use the same services
as people, under the same authorization. A change that is small, deletes nothing and can be
undone as one step may apply at once. Everything else waits for a person. The server decides
which, not the agent.

For a whole job, step by step, see [Guide: let an agent fix a column, safely](../guides/agent-fixes-a-column/).

## Connect an agent

1. Open a workbook and choose **Connect agent**, at the top. Choose **Read only** or
   **Read and edit**, then pick your agent.
2. Choose **Create key**. The key (`agc_…`) is shown once and works for 90 days. It covers
   every workbook in the same space.
3. Configure the client with the setup shown:

   **Streamable HTTP** (clients that speak it, such as Claude Code):

   ```sh
   claude mcp add --transport http alephgrid \
     http://127.0.0.1:7878/mcp \
     --header "Authorization: Bearer agc_…"
   ```

   **stdio** (clients that start a program; Claude Desktop is not tested yet): the `alephgrid`
   program forwards stdio to a running server.

   ```json
   {
     "mcpServers": {
       "alephgrid": {
         "command": "alephgrid",
         "args": ["mcp", "--url", "http://127.0.0.1:7878"],
         "env": { "ALEPHGRID_AGENT_TOKEN": "agc_…" }
       }
     }
   }
   ```

On a team server, a space owner can also open the space's settings and choose **Agent
connections…**, to pick single workbooks and how many days the connection lasts (1–366).

Keys work only from the server's own computer. An agent on another computer signs in through
the server with OAuth 2.1. `--allow-static-agent-tokens-remote` accepts keys from anywhere.

To give one local agent a folder of workbooks without a separate server, let it start
`alephgrid mcp --serve ./my-data`.

Removing a key ends its access at once, results included. The **Agent** panel shows what an
agent did and what waits for you. There you can approve, reject, undo or stop.

:::caution
What an agent reads goes to its model provider under that provider's terms. Give a
connection only the workbooks it needs.
:::

## Tools

| Tool | What it does |
|---|---|
| `list_workbooks` | Workbooks the connection may read, with their tables and sheets |
| `search_catalog` | Tables, columns, sheets, saved queries and analyses matching words |
| `describe_workbook` | Schema cards: columns, types, row counts and five sample values per column; sheets; saved queries; analyses |
| `preview_table` | Up to 500 rows of a table from an offset, with chosen columns, filters and sort |
| `read_sheet` | Shown values of a sheet range (at most 5,000 cells) and its formulas |
| `read_range` | The cells of a sheet range as people see them, a Table's cells included |
| `run_query` | Read-only DuckDB SQL (up to 10,000 rows kept behind the handle) |
| `explain_query` | The engine's plan for a read-only query, without running it |
| `run_saved_query`, `run_analysis` | A saved query or analysis, by name or id |
| `fetch_result` | More rows of a result, by handle |
| `verify_result` | Recompute a result and compare it with its receipt |
| `job_status`, `cancel_job` | Requests still running after `wait_seconds` (default 20) |
| `write_cells` | Type values and formulas into cells, up to 100,000 at a time |
| `format_range` | Set the format of ordinary cells |
| `add_sheet`, `add_column` | Add a sheet, or a column to a Table |
| `set_view` | Set the sort and filters everyone sees a Table with |
| `create_chart`, `update_chart` | Place a chart, or change one |
| `create_summary` | Group a Table and write the result |
| `delete_rows`, `delete_columns`, `delete_sheet` | Delete. These always wait for a person |
| `undo_step` | Take back a step this connection made |
| `changeset_status`, `list_changesets`, `withdraw_changeset` | Follow a change that waits, or take it back |
| `list_controls` | The checks every change must pass and the periods that are locked, with what each check says about the data now |
| `list_lake_connections`, `browse_lake` | The [lake connections](../connect/lake-connections/) the space can read, and the tables or Parquet files in one. Credentials are never shown |
| `query_lake` | Read a lake table, pinned to one snapshot, into a result with a handle |

A server started with `--features governance` shows nine more tools. With them an agent asks, and a person decides:

| Tool | What it asks for |
|---|---|
| `propose_sql_change` | An INSERT, UPDATE or DELETE on a table. It is previewed at once and applied only when a person approves |
| `propose_append_rows` | Up to 5,000 new rows for a table |
| `propose_table_from_query` | A new table from a read-only query |
| `propose_table_from_lake` | A new table from a `query_lake` result. The table records the snapshot it came from |
| `propose_saved_query` | A query saved in the workbook |
| `propose_descriptions` | Descriptions of tables and columns |
| `propose_publish` | Publishing a table to an Iceberg catalog. A person approves, and then promotes it |
| `proposal_status` | Whether a proposal is pending, approved or rejected |
| `request_approval` | A named person, by email, to look at a waiting change now. Asking approves nothing |

That is every tool in 0.7.0: 33 without `governance`, 42 with it. An agent that uses a **Read only** key
sees only the tools that read. The
[MCP guide](https://github.com/alephgrid/alephgrid/blob/main/docs/MCP.md) describes the arguments of each.

Replies show the first 100 rows with the row count, a truncation flag and a **handle**
for fetching more. The server also serves two resources: `alephgrid://guide` and
`alephgrid://workbooks/{id}` (the schema cards).

## What applies at once

The server runs each change, measures it, and then decides. What the agent says about its
change does not count. A change applies at once only when:

- it can be undone as one step;
- it deletes nothing;
- it overwrites at most 1,000 filled cells, fills at most 1,000,000 empty ones and formats at most
  500,000, counted for each person and workbook over ten minutes;
- no approval rule or check of the workbook stands in the way.

Everything else waits, and shows what it would change. On approval the server runs it again. It
is refused if what it touches has moved since.

**After an agent read text**, such as notes or names, small changes still apply on your own
computer, and the step says what was read. On a team server they wait. A change that could carry
data out of the workbook, such as a formula with `HYPERLINK` or a new web address, waits in both.

**On a team server** every change waits until an owner of the space allows direct changes in that
workbook. An owner can also lower the limit of 1,000 cells, or make every change wait. Nobody can
raise it.

## The built-in assistant

**Ask** opens a chat beside the sheet. The assistant uses the same tools as an agent you connect,
and the same rules decide what applies at once. It runs on your own Anthropic API key. Other
providers are not supported yet.

- **What is sent.** Nothing, until you add a key and send a message. Then Anthropic gets your
  messages, the names, types and sample values of the workbook's Tables, and the cells and rows the
  assistant reads. The
  [security guide](https://github.com/alephgrid/alephgrid/blob/main/docs/SECURITY.md#the-built-in-assistant)
  has the full list.
- **Turning it off.** An owner can do it for a workbook, and `--no-assistant` does it for the whole
  server. On a server with accounts it is off in each workbook until an owner turns it on.
- **Chats** are kept in memory, at most ten for each person. They end when the server stops. The
  changes stay, with their undo.

## Receipts

Every result an agent sees is stored for 24 hours with a receipt:

- the SHA-256 of the result bytes and of the request;
- the workbook revision and source tables;
- the engine versions (Alephgrid, DuckDB);
- a digest of the connection's access (scope, SQL setting, expiry);
- the row count, the truncation flag, and the issue and expiry times.

Fetching a page of a result needs the same connection with the same access as when the
result was issued, before it expires, a workbook that is still readable, and stored
bytes that match the hash. `verify_result` recomputes the result and reports **stale**
when the workbook has changed since the result was issued.

## Limits and safety

- Connections read as a viewer. They change a workbook only through the tools above. The agent
  of someone who can only view never changes anything.
- Changing statements, file access and network access in SQL are refused by the server's
  SQL policy. `--disable-sql` turns `run_query` off.
- Agent tokens work only at `/mcp`; session cookies and service tokens are refused
  there. Cell contents and query results are data: nothing in a cell can change what a
  connection may do.
- Agents can read pivot tables, but not make or change them. They cannot open saved versions.
- A connection may read 1,000,000 rows and 1 GB in a day, unless the owner sets another limit. After
  that, reading is refused until 00:00 UTC.
- A column can have a label: public, internal, confidential or restricted. An agent sees the values
  of columns above its own label masked. It starts at internal.
- At most 4 requests run at once per connection. Jobs live in the server process and are
  forgotten after an hour or on restart; stored results and their handles survive.
- The tools that read were tested with MCP Inspector and Claude Code over both transports
  (7 November 2026); Claude
  Desktop and ChatGPT are not tested yet.
- Time-zone functions (`AT TIME ZONE` and other ICU functions) are not available, since
  DuckDB extensions cannot be loaded; work in UTC with `epoch_us`. Catalog search
  matches words in names and SQL, without full-text search, for the same reason.

The protocol details — `POST /mcp` takes one JSON-RPC message per request, supported
protocol versions, session ids — are in the repository's
[MCP guide](https://github.com/alephgrid/alephgrid/blob/main/docs/MCP.md). Roles and
service tokens for non-agent integrations are on the [teams](../teams/) page.

## Discovery

Machine-readable descriptions of this MCP interface, for agent tooling and registries:

| URL | What |
|---|---|
| `https://alephgrid.dev/.well-known/mcp/server.json` | MCP Registry [`server.json`](https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json) manifest (also served at `/.well-known/mcp.json`) |
| `https://alephgrid.dev/llms.txt` | [llms.txt](https://llmstxt.org/) index of this documentation |
| `https://alephgrid.dev/llms-full.txt` | The complete documentation as one file |

The manifest's remote URL is a template — Alephgrid is self-hosted, so the endpoint is
`<your server origin>/mcp` with your own `agc_…` token; there is no hosted endpoint at
`alephgrid.dev`. The site's own server at `https://alephgrid.dev/mcp` is another thing: it only
[reads this documentation](../docs-mcp/) and cannot reach your workbooks.
