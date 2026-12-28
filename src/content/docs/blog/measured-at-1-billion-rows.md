---
title: "20 million, 100 million and 1 billion rows: what we measured"
date: 2026-12-28
authors: alephgrid
excerpt: 100 million rows work on a 16 GB machine, and 1 billion on a 128 GB server. Many formulas over a very big table are still slow. These are the times, the machines and the limits.
---

On 25 December 2026 we measured Alephgrid with tables of 20 million, 100 million and 1 billion rows.
100 million rows work on a machine with 16 GB of memory and the default settings. 1 billion rows work on a server
with 128 GB. Many formulas over a very big table are the weak point.

## The two machines

- **For 20 and 100 million rows:** a laptop-class machine with 4 virtual processors, 16 GB of memory and a network
  disk. It was a cloud machine of that size, not a real laptop.
- **For 1 billion rows:** a server with 12 virtual processors, 128 GB of memory and local NVMe disks. It ran with
  a longer time limit for each request, and more temporary disk space, than the default.

The data was a made-up table of orders with 10 columns. We used a development build of 0.6.0 from two days before
the release. Each step ran 3 times, and we show the middle value.

## Everyday steps

| Step | 20M rows, 16 GB | 100M rows, 16 GB | 1B rows, 128 GB |
|---|---|---|---|
| Import a Parquet file | 37 s | 171 s | 25 min |
| Show a page of rows | 14 to 18 ms | 14 to 96 ms | 23 to 25 ms |
| Filter to 5% of the rows | 0.28 s | 2.5 s | 23.7 s |
| Sort by a number | 3.7 s | 18.5 s | 110 s |
| Sort by long text, every value different | 12.0 s | 50.5 s | 456 s |
| Change one cell | 137 ms | 148 ms | 263 ms |

Alephgrid asks only for the rows you look at, so a page shows quickly at every size. Sorts, filters and imports
take longer as the table grows. At 100 million rows, a page took 14 to 17 ms right after the import, and up to
96 ms after the heavy steps.

The workbook took 3.1 GB on disk at 100 million rows, and 30 GB at 1 billion.

## Formulas over the whole table

We used `SUMIFS` with 3 conditions, and measured until every cell had its value.

| Formulas | 20M rows, 16 GB | 100M rows, 16 GB | 1B rows, 128 GB |
|---|---|---|---|
| 1 | 0.35 s | 0.88 s | 2.8 s |
| 100 | 6.5 s | 26.7 s | 92 s |
| 1,000 | 69 s | not run | does not finish |

The time grows with the number of formulas times the number of rows. One round of calculation may take 10 minutes.
After that the cells show an error that says it took too long. On the server, 10,000 formulas over 100 million rows
did not finish either.

If you need hundreds of totals from a very big table, use one pivot table or one summary instead. A pivot table took
2.1 s at 100 million rows on the 16 GB machine.

We checked every set of formulas that finished against a direct query of the data, up to 1,999 cells per set. No
value was wrong.

## Other limits

- **Memory.** At 100 million rows, the sort by long text used up to 13 GB of the 16 GB. Close other large programs
  first. At 1 billion rows the same sort used 106 GB on the server.
- **Undo.** A change of more than 1,000,000 rows cannot be undone. Undo says so and changes nothing.
- **Agents.** The first thing an agent asks is a description of the workbook. That took 68.4 s at 100 million rows
  on the 16 GB machine.
- **First open after a restart.** If agents have worked in a very large workbook, this takes about 5 s at 100
  million rows and about a minute at 1 billion. Later opens take about a second.
- **Exports.** Very large tables need temporary disk space. The default allows 32 GiB, and `--temp-budget` raises it.

## What we do not know yet

The numbers for 1 billion rows come from one server. Some steps there ran on a workbook that an earlier test had
changed, so we do not show them. We will measure again at 1 billion rows: pivot tables, SQL grouping, exports, agents
and several people at once.

The test scripts are not in the repository yet. The [performance page](../../performance/) has the full tables, the
method and all the limits.

## Try it

This starts Alephgrid with a sample table of 20 million flights:

```bash
npx alephgrid --demo-rows 20000000
```

Or start it with your own file:

```bash
npx alephgrid orders.parquet
```

It needs Node 18 or newer, on macOS or Linux. The [install page](../../install/) has the other ways. To go on, read
[Big tables](../../docs/big-tables/) and [Table formulas](../../docs/table-formulas/).
