---
title: Lake connections for agents
description: Let an agent read Iceberg catalogs, Parquet in S3, Lance, Athena or Databricks SQL directly, without a workbook table. Experimental. What works, setup, limits and safety.
---

A lake connection lets an **agent** read data where it lies, without a table in a workbook first. The agent gets the
rows of its question as a result. It can then propose to keep them as a table.

:::caution
These connections are experimental and have not been tried with the real services. On a fresh install of 0.6.0,
Iceberg, S3 and Lance do not work, because `alephgrid extensions install` cannot download what they need: the
address answers "not found". Athena and Databricks SQL do not use that download.
:::

## When to use it

Use it when an agent should answer questions from a very large table that you do not want to copy, and your team
already keeps it in one of these systems:

| Kind | Reads | Where the query runs |
|---|---|---|
| Iceberg REST catalog | Iceberg tables | In Alephgrid |
| S3 Parquet | Parquet files under a folder of a bucket | In Alephgrid |
| Lance dataset | One dataset | In Alephgrid |
| Athena | Tables of one database | In Athena |
| Databricks SQL | Tables of one schema | In Databricks, on a SQL warehouse |

People cannot open these in **Get data**, except [S3](../s3/). For a table that people work on, use one of the
[other sources](../overview/).

## Before you start

1. Start the server so that the home page shows spaces and lake connections:

   ```sh
   alephgrid --features warehouses,teams
   ```

2. For Iceberg, S3 and Lance, install the extensions once. This is the step that fails for 0.6.0:

   ```sh
   alephgrid extensions install --dir ./alephgrid-data/extensions
   ```

3. Make a sign-in that can only read. For Athena and Databricks SQL this matters most, because the query of the
   agent runs there with the rights of that sign-in.
4. [Connect an agent](../../agents-mcp/) to the space.

## Add the connection

An owner of the space does this. Agents cannot.

1. On the home page, right-click the space in the list on the left, or press the button beside its name.
2. Choose **Lake connections…**, then **Add connection…**.
3. Choose the kind, press **Next**, fill in the fields and press **Add**. The hint under **Credentials** names the
   words that it takes, such as `static` or `token`.
4. Press **Test**. It lists what the connection can read.

**Revoke** ends a connection. Results that were read stay.

## What the agent can do

| Tool | What it does |
|---|---|
| `list_lake_connections` | Names the connections of the space |
| `browse_lake` | Lists tables, or files |
| `query_lake` | Reads one table, with a read-only query over it, into a result |
| `propose_table_from_lake` | Asks to keep a result as a table. A person decides |

You can ask, for example: "Which connections do you have? In the events table, how many rows are there for each day of
last week?"

For Iceberg, S3 and Lance, each read is tied to one snapshot, version or list of files, and the receipt names it. The
same read can be repeated later. For Athena and Databricks SQL, the receipt names the service's query id, and the read
cannot be repeated exactly.

## Security

- What the agent reads goes to its model provider. Give the connection only the data that may go there.
- Keys and tokens are encrypted on your server. The agent never sees them.
- `query_lake` refuses Postgres and the other databases that people connect with **Get data**. No agent sends SQL to
  those.
- Endpoints must be public `https` addresses. For a store on your own network, start the server with
  `--allow-private-lake-endpoints`.
- On a server with accounts, a connection cannot use the server's own AWS identity unless it was started with
  `--allow-lake-server-identity`. Even then only an administrator can add one.

## Limits and known issues

- Not tried with the real services. The extension download fails for 0.6.0.
- 10,000,000 rows, and ten minutes for one read in Alephgrid.
- With `--disable-sql`, an agent can read a table but cannot send a query over it.

## Errors you may see

| Message | What to do |
|---|---|
| "The iceberg extension is not installed: run `alephgrid extensions install`" | Install the extensions. For 0.6.0 this fails: see the note at the top |
| "… must use https; http endpoints need --allow-private-lake-endpoints" | Use `https`, or start the server with that flag |
| "Auth is one of …" | Type one of the words that the message lists |

## Next

- [Agents over MCP](../../agents-mcp/)
- [Connect your data](../overview/)
