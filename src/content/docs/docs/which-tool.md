---
title: Which tool for which job
description: Sheet formulas, table formulas, Analyze, pivot tables, SQL, your own functions, Python or an agent. A guide by task, with the honest limits of each.
---

Alephgrid often has several ways to reach the same result. This page says which one to reach for first, and when to
change to another.

## The short answer

| You want to | Use first | Change to another when |
|---|---|---|
| Open a big file | [**Get data → File**](../connect/files/) | The rows change every day: [connect the database](../connect/overview/) |
| Look something up, find rows | Sort and filter on the table | You need a condition over two tables: SQL |
| Add one column to a table | A [table formula](../table-formulas/) | The logic needs loops or patterns: [Python](../python-functions/) |
| Clean a column | The clean-up tools in the **Data** menu | The rule is special: a table formula or Python |
| Join two tables | `XLOOKUP` in a table column | There is more than one match, or more than one key: Analyze or SQL |
| Summarise | A pivot table | You need the result in a query, or steps after it: SQL |
| Build a model or a budget | Sheet formulas | The inputs come from a big table: read them with `SUMIFS` |
| Show numbers to others | Charts, and a dashboard | |
| Repeat a calculation in many places | [Your own function](../functions/) | |
| Have fresh numbers every morning | A [schedule](../connect/overview/#refresh-and-schedules) on a connected table | |
| Work together | A [server with accounts](../teams/) | |
| Hand over a longer task | An [agent](../agents-mcp/) | You can do it in one step yourself |

## Two kinds of cells

Most confusion goes away when you know that Alephgrid has two kinds of cells.

**Ordinary cells** work as in any spreadsheet. Each cell has its own value or formula. They suit models, budgets, notes
and lists of a few thousand rows.

**Tables** are blocks of rows that DuckDB keeps on disk. A column has one type and, if it is calculated, one formula for
every row. They suit data: 10,000 rows or 100 million.

Keep data in a table. Keep the thinking in ordinary cells beside it, or on another sheet, and let them read the table:

```text
=SUMIFS(orders[amount], orders[region], A2)
```

If you have a block of ordinary cells that is really data, select it and choose **Insert → Table…**.

## Job by job

### Open a big file

Choose **Data → Get data… → File**. Files become tables, so a file with millions of rows opens like a small one. Parquet is
better than CSV if you can choose. XLSX files become ordinary cells and may have at most 2,000,000 of them. See
[Files](../connect/files/).

### Clean a column

| Problem | Tool |
|---|---|
| Double rows | **Data → Remove duplicates…**. The first of each stays. You can undo it |
| One column that should be two | **Data → Split text to columns…**. In a table, the column stays and new ones hold the parts |
| Spaces around the text, a wrong type | **Data → Table → Data tools…**. It shows a preview and makes a **new** table, so the source is safe |
| A few wrong words | **Edit → Find and replace…** |
| A fixed rule, such as capitals without dashes | A calculated column: `=UPPER(SUBSTITUTE([@sku], "-", ""))` |
| A pattern, such as "1h 25m" | A [Python function](../python-functions/#read-a-duration) |
| Values that must not be wrong again | **Data → Data validation…** |

Check the preview when you convert text to dates. `4/1/27` can be read as the year 4
([#146](https://github.com/alephgrid/alephgrid/issues/146)).

### Join two tables

**One match for each row**, such as the name of the customer of each order: add a column with a lookup. It is one query for
the whole column.

```text
=XLOOKUP([@customer_id], customers[id], customers[name], "unknown")
```

**Without a formula**: choose **Data → Analyze…**, then a join. It takes one key from each table. It also tells you when a key
is repeated and how many rows would come out, before anything is made. That is the best protection against a join that
multiplies your rows. It can keep a result of up to 10,000 rows.

**Several keys, several tables or a large result**: use [SQL](../sql-workspace/).

### Summarise

| Tool | Best for | Know before |
|---|---|---|
| **Insert → Pivot table…** | A summary that you change by dragging fields, and that stays on the sheet | It follows its source. Over 1,000,000 source rows it waits until you choose **Refresh** |
| **Data → Analyze…** | A quick question, a chart, a report with subtotals | The preview shows 500 rows. The sums always use all rows |
| `SUMIFS`, `COUNTIFS`, `AVERAGEIFS` in cells | A fixed layout, such as a monthly report | Each formula reads the whole table. See the limit below |
| `GROUP BY` in SQL | A result that you filter, join or keep | You write a query |

:::caution
Many formulas over a very large table are slow. One `SUMIFS` over 100 million rows took 0.88 seconds, and 100 of them took
26.7 seconds, on a machine with 16 GB. At 1 billion rows, 1,000 of them do not finish. For a grid of totals, use one pivot table
or one query instead of hundreds of formulas. All measurements are on the [Performance](/performance/) page.
:::

### Calculate with your own rules

Go down this list and stop at the first that works:

1. A **built-in function** in a cell or a column.
2. A **Formula function**: a normal formula with a name, for cells.
3. A **SQL function**: one expression, for table columns and queries. Better than Python over many different rows.
4. A **Python function**: for loops, patterns and packages. Each different input is a call, in batches of 1,000. One value comes back
   for each call.

The first three need no setup. Python needs a [runtime](../python-functions/#turn-python-on). See
[Your own functions](../functions/).

### Ask a question in SQL

Choose **Tools → SQL workspace**. Use it when the question has several steps, several tables or a large result. A query reads the tables of
the workbook, connected tables too. It never reaches the internet, your files or your database. Ordinary cells are not tables, so make a
table of them first. See [The SQL workspace](../sql-workspace/).

### Keep numbers fresh

Three things can go out of date, and they are refreshed in different ways:

| What | How it becomes fresh |
|---|---|
| A connected table | **Refresh now**, or a schedule from every 5 minutes to once a week |
| A table made from a query | Only when you refresh it. It is marked as out of date when its sources change |
| A pivot table | By itself, up to 1,000,000 source rows. Above that, with **Refresh** |

**Data → Refresh all** does all three. Formulas that read a table follow by themselves.

A schedule runs only while Alephgrid runs. For numbers at seven each morning, run it on a computer that stays on. See
[Self-hosting](../self-hosting/). A table from a file cannot be refreshed.

### Work with a team

Run Alephgrid on a server with accounts. Put the workbook into a space, and give people a role there, such as viewer, editor or owner.
Several people can edit one workbook at the same time. See [Collaboration and teams](../teams/).

For somebody outside, export the sheet as XLSX, or the table as CSV or Parquet.

### Let an agent work

Use an agent for a task that you can describe but that takes many steps: "Find customers that appear twice, and list them on a new
sheet." Choose **Connect agent**, or use **Ask** with your own Anthropic key.

- Small changes that only add things apply at once, and you can undo them. Deletions and large overwrites wait for you.
- What the agent reads goes to its model provider. Give it only the workbooks that it needs.
- Check its numbers. Ask it to leave formulas instead of values, so that you can see how a result came about.
- On a very large table its first step is slow: describing a workbook with 100 million rows took 68 seconds in our measurement.

See [Agents over MCP](../agents-mcp/).

## If it is slow

| What you see | Try |
|---|---|
| A sheet with hundreds of `SUMIFS` takes minutes | One pivot table, or one query, then read that result |
| Every edit is slow in a workbook with some hundred thousand ordinary cells | Turn the data into a table. Every edit recalculates and saves all sheets |
| A Python column takes long | Use a SQL function, or call Python on a table of the different values and look the results up |
| A connected table takes long to refresh | A view with fewer rows or columns. For Postgres, name a [last-changed column](../connect/postgres/#how-a-refresh-reads) |

## Next

- [Guide: price your parcels with one named rule](../guides/own-function/)
- [Guide: a monthly report that updates itself](../guides/monthly-report/)
- [Guide: let an agent fix a column, safely](../guides/agent-fixes-a-column/)
- [Guide: from a database to a report](../guides/database-to-report/)
- [Guide: clean a big file](../guides/clean-a-big-file/)
- [Connect your data](../connect/overview/)
- [Python functions](../python-functions/)
- [Performance](/performance/): what was measured, and the limits
