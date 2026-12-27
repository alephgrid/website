---
title: File compatibility
description: What Alephgrid imports and exports, and how XLSX round-trips.
---

## Import

| Format | Becomes |
|---|---|
| CSV / TSV (auto-detected) | Table |
| Parquet | Table |
| JSON / JSONL | Table |
| gzip of the above | Table |
| Arrow / Feather | Table |
| XLSX | Editable sheets |
| ODS | Editable sheets |

Imports are streamed and reviewed in the **Get data** window, with column types and samples, before anything is added.
Drag and drop or pass a path on the command line.

## Export

| Source | Formats |
|---|---|
| Any table or filtered view | CSV, Parquet, Arrow, JSON lines |
| Sheets | XLSX, with a report of anything XLSX cannot hold; ODS |

## XLSX round-trip

Formatting (bold, italic, underline, strikethrough, sizes, colours, borders, alignment, wrap,
number formats, merged cells) and layout (frozen rows and columns, sizes, hidden rows and
columns) are kept through XLSX import and export. So are allowed values, colour rules, locks,
groups, links, notes, sparklines, pictures and comment threads. Charts of the kinds that the export
window lists are in the file too. A lock becomes sheet protection without a password, so anyone can
take it off in the file.

A table is in the file as a sheet when you include tables: at most 500,000 cells per table and
1,500,000 in all. A larger table is cut, and a note in the file says so. When the file is imported
into Alephgrid again, that sheet becomes a table again.

An ODS file keeps values, formulas, formats, widths, merged cells, links, notes, borders and frozen
panes. It leaves out rules, locks, groups, charts, sparklines and pictures.

## Storage

Every workbook is one DuckDB file, sheets included, in its own folder of a plain data directory:
`./alephgrid-data` by default. Change it with `--data-dir` or `ALEPHGRID_DATA_DIR`. Nothing is uploaded
anywhere.

```
alephgrid-data/
  <workbook-id>/
    workbook.json   # name and dates
    data.duckdb     # tables, sheets, formulas
  .trash/           # deleted workbooks
```

A deleted workbook's folder moves to `.trash/`. The on-disk format is described in the repository's
[architecture guide](https://github.com/alephgrid/alephgrid/blob/main/docs/ARCHITECTURE.md).
 Back up with
`--backup-to` or from Administration rather than copying files of a running server; see the
[operations guide](https://github.com/alephgrid/alephgrid/blob/main/docs/OPERATIONS.md).
