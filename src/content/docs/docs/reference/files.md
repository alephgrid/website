---
title: File compatibility
description: The files Alephgrid imports and exports, what an Excel or OpenDocument file keeps and leaves out, and where workbooks are stored.
---

[Importing and exporting data](../../importing-data/) shows the steps, and [Files](../../connect/files/) the types and errors. This page lists what each format holds.

## Import

| Format | Becomes |
|---|---|
| CSV, TSV | Table |
| Parquet | Table |
| JSON, JSON lines | Table |
| Arrow | Table |
| CSV, TSV or JSON compressed with gzip | Table |
| Excel (`.xlsx`) | Sheets that you can edit |
| OpenDocument (`.ods`) | Sheets that you can edit |

You see the columns, their types and the first rows before anything is added. Files with a password are refused.

## Export

| From | Formats |
|---|---|
| A Table, sorted and filtered as you see it | CSV, Parquet, Arrow, JSON lines |
| The workbook | Excel (`.xlsx`), OpenDocument (`.ods`) |

Before it writes an Excel file, Alephgrid lists what the file leaves out or changes.

## What an Excel file keeps

| Part of the workbook | In the `.xlsx` file |
|---|---|
| Formulas, values and cell formats | Yes |
| Merged cells, frozen rows, sizes, hidden rows, groups | Yes |
| Data validation, conditional formatting | Yes. A rule for the words a text contains keeps only the length, and a note says so |
| Links, notes, pictures, shapes, sparklines from the menu | Yes |
| Comments | Yes, as threads. A cell has one thread in the file |
| Page setup, calculation options, cell styles | Yes |
| Scenarios | Yes, up to 32 cells each |
| Protection of a sheet | Yes, with its password if it has one |
| Tables | As sheets, when you include them. See below |
| Pivot tables | Their values only |
| Column, stacked, bar, line, area, scatter, pie, doughnut, combo, bubble, stock and radar charts | Yes, as real charts |
| Histograms | As columns that touch |
| Waterfall, funnel, pareto, box, treemap, sunburst and gauge charts | No |
| Drawings of `=SPARKLINE`, and icons | No |
| Formulas that read a Table | Their values |
| Versions, history, checks and receipts | No |

:::caution
Protection in a file is weak: whoever has the file can take it off. The file also holds every formula, the hidden ones
too, when an editor exports it.
:::

The files have not been checked in other spreadsheet programs for every feature. Look at an important file before you
send it.

### Tables in an Excel file

When you include Tables, each becomes a sheet with a header row. At most 500,000 cells of a Table and 1,500,000 in all
are written. A larger Table is cut after its first rows, and the export says how many rows are missing. For all rows,
export the Table as CSV or Parquet.

A calculated column that reads only its own row stays a formula in the file. Others become values.

When you import the file into Alephgrid again, those sheets become Tables again, with their calculated columns.

## What an OpenDocument file keeps

An `.ods` file keeps values, formulas, formats, borders, widths, merged cells, links, notes, frozen rows and columns,
groups and color rules.

It leaves out data validation, protection, charts, comments, sparklines, pictures and page setup.

## Where workbooks are stored

Each workbook is a folder in one data folder on your computer or server. By default that is `alephgrid-data` in the
folder where you start Alephgrid. Change it with `--data-dir` or `ALEPHGRID_DATA_DIR`.

```text
alephgrid-data/
  <workbook-id>/
    workbook.json   # name and dates
    data.duckdb     # Tables, sheets, formulas, history
  .trash/           # deleted workbooks
```

Do not copy these files while the server runs: the copy can be incomplete. Make a backup as
[Operations](../../operations/) describes.
