---
title: Importing and exporting data
description: Supported file formats, the streamed import review, exports, and where your data lives on disk.
---

Alephgrid imports files as tables or sheets and exports them back out. Imports are streamed —
a file is never read into memory whole — and reviewed before anything is created.

## What you can import

| Format | Becomes | Notes |
|---|---|---|
| CSV / TSV | Table | Delimiter and types auto-detected |
| Parquet | Table | Read by DuckDB's native reader |
| JSON / JSONL | Table | One table per file |
| Arrow / Feather | Table | Feather version 1 files are refused |
| gzip | Table | Compressed CSV/TSV/JSON, decompressed on the fly |
| XLSX | Editable sheets | One sheet per worksheet, with formulas and formatting |
| ODS | Editable sheets | Values, formulas, formats, widths, merged cells, links and notes |

Three ways to get data in:

- **Drag and drop.** Drop a file onto an open workbook, or anywhere on the hub page.
- **Get data.** One dialog for files, pasted rows, a Postgres or MySQL database and SQL queries, with a
  look at the first rows.
- **Command line.** Pass the file when you launch:

```bash
alephgrid flights.parquet   # opens with the file loaded
```

## The import review pane

Before an import creates anything, the file is staged and you review it in the **Get data** window:

- **Column types and samples.** The detected columns with their types and the first rows,
  so you can see what the reader made of the file.
- **Type overrides.** Change a column's type before importing. For CSV the override is
  applied inside DuckDB's CSV reader, so text such as `007` stays exact instead of becoming
  `7`; for Parquet and JSON it is applied as a cast.
- **Progress and cancellation.** The import runs as a job that reports progress and can be
  interrupted — only that job, nothing else.
- **Errors you can fix.** A value the reader cannot parse comes back as a structured problem
  (line, column, value, suggested type), so you can change the type and retry the same
  upload instead of starting over.

An XLSX file previews the sheets it would add and lists what will not come across.

## Connected Tables

A Table from Postgres or MySQL stays connected to its source. It is read-only: you can sort, filter, add
calculated columns and use it in formulas. Click the source's name at the right of the formula
bar for the rest.

- **Refresh** it when you ask, or on a schedule: every so many minutes, or daily. Schedules run
  only while the server runs.
- **Make an editable copy** to change values without the connection.
- **Turn on write-back** to send changes to a Postgres source. An owner does this once for the Table.
  What you type then waits in the workbook. **Review and send** writes all of it in one
  transaction, or none. If a row changed at the source, you see both values and choose.

Write-back needs a primary key, and a small table that Alephgrid uses to mark what it sent.
Agents cannot send, and cannot change what waits. The limits are in the
[sheet tools guide](https://github.com/alephgrid/alephgrid/blob/main/docs/SHEET_TOOLS.md#connected-tables), and
the database setup in the
[operations guide](https://github.com/alephgrid/alephgrid/blob/main/docs/OPERATIONS.md#linked-postgres-tables).

**MySQL** is read only. The same connection is meant for MariaDB, but it has not been tried there. See the
[MySQL guide](https://github.com/alephgrid/alephgrid/blob/main/docs/MYSQL.md). **Amazon Redshift**, also
read only, is experimental: it has not been tried with a real cluster, and shows only when the server
runs with `--features warehouses`.

## What you can export

| Format | Of what |
|---|---|
| CSV | Any table, or the current filtered view |
| Parquet | Any table, or the current filtered view |
| Arrow | Any table, or the current filtered view |
| JSON lines | Any table, or the current filtered view |
| XLSX | Sheets, with a fidelity report |
| ODS | Sheets |

Exporting a filtered view writes the rows you see: hidden columns stay hidden and the raw
values are kept, regardless of display formatting. Exports stream straight from a single
snapshot of the data to the file — nothing is held in memory — so exporting a
hundred-million-row table works the same as a small one.

The XLSX export comes with a report of anything it leaves out. Charts and comments stay in the
workbook.

The SQL workspace can also export the complete result of a query — see
[the SQL workspace](../sql-workspace/).

## Where data lives on disk

Everything is plain files in one directory, `./alephgrid-data` by default (change it with
`--data-dir` or `ALEPHGRID_DATA_DIR`):

```
alephgrid-data/
  <workbook-id>/
    workbook.json   # name, created
    data.duckdb     # tables, sheets, formulas
  .trash/<id>/      # deleted workbooks, restorable
```

Each workbook is one DuckDB file holding its tables, sheets, formulas and saved queries.
Deleting a workbook moves its directory to `.trash/`, where it stays restorable until
purged. Back up the data directory and you have backed up everything.

Details of the on-disk format are in the repository's
[architecture guide](https://github.com/alephgrid/alephgrid/blob/main/docs/ARCHITECTURE.md).

## Next

- [Connect your data](../connect/overview/): each source, step by step
- [Analyze without SQL](../analyze/)
- [Big tables](../big-tables/)
- [Install and first workbook](../getting-started/)
