---
title: Files
description: Open CSV, Parquet, Arrow, JSON, XLSX and ODS files. How types are read, how to keep leading zeros, the limits, and every error you may see.
---

Opening a file is the simplest way to bring data in. The file is copied into the workbook, and the file
itself is never changed.

## When to use a file

Use a file when you have an export, when the data does not change, or when the table is larger than the
10,000,000 rows that a [connected table](../overview/) can hold.

Use a [database connection](../overview/) instead when the rows change every day. A file has no
**Refresh**: to get new rows, you import the new file.

## Before you start

| Format | File names | Becomes |
|---|---|---|
| CSV and TSV | `.csv`, `.tsv`, `.txt` | A table |
| Parquet | `.parquet` | A table |
| Arrow and Feather | `.arrow`, `.arrows`, `.feather` | A table |
| JSON | `.json`, `.jsonl`, `.ndjson` | A table |
| CSV or JSON, compressed with gzip | `.csv.gz`, `.json.gz` | A table |
| XLSX | `.xlsx` | Sheets you can edit |
| ODS | `.ods` | Sheets you can edit |

If you can choose, use **Parquet** for big tables. It is smaller, it is read faster, and it carries the
column types, so nothing has to be guessed.

You need free disk space for the uploaded copy and for the workbook at the same time. Nothing else needs
to be installed.

## Open a file in the app

1. Choose **Data → Get data…**. **File** is chosen already. You can also drop the file anywhere on the
   workbook or on the home page.
2. Press **Choose a file**, or drop the file on the dialog.
3. Look at the first rows and at the type under each column name. Change a type if it was read wrong.
4. Give the table a name. You use this name in formulas, so keep it short. Spaces and hyphens become `_`.
5. Press **Add to workbook**. While it runs, the button beside it says **Stop**.

For example, this file:

```text
sku,region,amount,day
ab-12,north,120.50,2026-01-04
cd-34,north,42.25,2026-02-11
```

is read as Text, Text, Number and Date, and opens as the table `orders` on a sheet of its own. You can use
it at once: `=SUMIFS(orders[amount], orders[region], "north")`.

An XLSX or ODS file is different. You choose which of its sheets to add, and you see a list of what will
not come across. The sheets keep their formulas and formats.

## Open a file from the command line

Name one or more files when you start Alephgrid. They are imported into a new workbook:

```sh
alephgrid orders.csv customers.parquet
```

There is no preview this way, so types are guessed. When a column has codes with leading zeros, look at
the types afterwards, or use the app.

## Paste rows

For a few hundred rows, choose **Get data → Paste**. Paste cells from a spreadsheet or lines of CSV, with
the column names first, and press **Preview**. From there it works like a file. For only a few cells,
paste straight into the sheet.

## Column types

You can give each column one of these types: Text, Whole number, Number, Decimal (2 or 10 places),
True/false, Date, Date and time, Date and time with zone, and Time.

**Keep leading zeros.** Postcodes, phone numbers and product codes are text, even when they look like
numbers. If `007` was read as text, leave it so. If you choose **Whole number**, the dialog warns you and
shows an example: "007 becomes 7. Choose another type to keep them."

**Money.** **Number** is a floating-point number, like in any spreadsheet. Choose **Decimal, 2 places** when
the cents must be exact.

**Reading options**, below the preview, are for CSV files:

| Option | Choices |
|---|---|
| Separator | Comma, Semicolon, Tab, Vertical bar |
| First row is | Column names, or a row of data |
| Decimal mark | Point or Comma |
| Text encoding | UTF-8, UTF-16 or Latin-1 |

Most files need none of them. In a file with `;` between the columns and numbers such as `12,50`,
Alephgrid finds both and says so: "Decimal mark: Comma, guessed from the numbers in the file." Press
**Change** if the guess is wrong. If letters such as `é` look broken, try the encoding Latin-1.

## What you get

A table that is a copy. You can edit every cell. The bar at the right of the formula bar shows the file's
name and "Edits stay in this workbook".

There is no limit on the number of rows. See [Performance](/performance/) for measured times at 20 million,
100 million and 1 billion rows.

## Security

- The file goes from your browser to your own Alephgrid server, and nowhere else.
- Uploaded files are not trusted. Arrow files are decoded in a separate process with a time limit of ten
  minutes, so a damaged file cannot stop the server.
- The workbook holds a full copy of the rows. Whoever may open the workbook may read them.
- An agent reads the table like any other table in the workbook. It cannot read files from your disk.

## Limits and known issues

- One upload may be 100 GiB (`--max-upload`). Uploads may use half of the temporary space, which is
  64 GiB unless changed (`--temp-budget`), so raise both for very large files.
- XLSX and ODS files: at most 2,000,000 cells. Export larger data as CSV or Parquet.
- Feather version 1 files are not read. Version 2 files are.
- In an Arrow file, durations and intervals become text.
- The types of a CSV column are guessed from a sample. A value far down in the file can still be a
  surprise. The import then stops with the line and the value, and nothing is added.
- There is no region setting yet. Dates that you type, such as `4/1/27`, are read with the month first
  ([#153](https://github.com/alephgrid/alephgrid/issues/153)).
- If you convert a text column to dates later, check the preview. `4/1/27` can be read as the year 4
  ([#146](https://github.com/alephgrid/alephgrid/issues/146)).
- When you add an XLSX file to a workbook that has sheets already, a formula that gives a date can show a
  plain number. Give the cell a date format
  ([#151](https://github.com/alephgrid/alephgrid/issues/151)).

## Errors you may see

| Message | What to do |
|---|---|
| "Line 3: “abc” in amount cannot be read as “Number”. Choose another type, or fix the file." | Press **Read “amount” as Text**, or correct that line |
| "This file is empty, or it holds no table: there is nothing to add." | Check that you chose the right file, and that the export has finished |
| "This file has no rows, only columns." | The file has only a first line. Or it is not a table at all, such as a PDF |
| "This is not a table that Alephgrid can read. Choose a CSV, Excel, Parquet, JSON or Arrow file." | Export the data in one of these formats |
| "This file is not a valid Parquet file." or "… too small to be a Parquet file" | The download or the export stopped too early. Make the file again |
| "The JSON could not be read: … unexpected end of data." | The file is cut off. Use JSON lines (`.jsonl`) for large exports |
| "this is a Feather version 1 file; save it again as Feather version 2 or as an Arrow file" | Save it again in the program that made it |
| "this .ods has a password; save it without one and import it again" | Remove the password |
| "this .ods holds more than 2000000 cells; import large data as a table from CSV or Parquet" | Export the sheet as CSV |

## Next

- [Guide: clean a big file](../../guides/clean-a-big-file/): bad values, double rows, export
- [Importing and exporting](../../importing-data/): exports, and where your data lives on disk
- [File compatibility](../../reference/files/): what XLSX and ODS keep
- [Which tool for which job](../../which-tool/)
