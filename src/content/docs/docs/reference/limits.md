---
title: Limits and systems
description: Where Alephgrid runs, and its limits for files, tables, formulas, undo and agents, each with a link to the page that explains it.
---

The limits that people ask about first, on one page. Each tool has more limits, on its own page.

## Where it runs

| System | What you need |
|---|---|
| macOS | macOS 11 or newer, on Apple silicon or Intel |
| Linux | glibc 2.31 or newer, on x86_64 or arm64 |
| Windows | 64-bit, on Intel or AMD. Tested on Windows Server 2022 only. There is no build for Arm processors |
| Docker | An amd64 or arm64 computer |

On Windows, Python functions and ADBC drivers do not work, and the data folder must be on a drive that keeps
access lists, such as NTFS. The
[operations guide](https://github.com/alephgrid/alephgrid/blob/main/docs/OPERATIONS.md#windows) lists what else is
different there.

`npx alephgrid` also needs Node 18 or newer. The [download page](/download/) has a command and a file for each system.

## Files and tables

- **Rows:** there is no fixed limit. [Performance](/performance/#fit) says which sizes were measured, on which machines.
- **One upload:** 100 GiB (`--max-upload`). Uploads may use half of the temporary space, which is 64 GiB unless
  you change it (`--temp-budget`). For a file larger than about 32 GiB, raise it to at least twice the file size.
- **Excel and OpenDocument files:** at most 2,000,000 cells. Files with a password are refused. What such a file
  keeps and leaves out is in [File compatibility](../files/).
- **A table connected to a database:** at most 10,000,000 rows. See [Connect your data](../../connect/overview/).
- **A pivot table on a sheet:** at most 100,000 cells and 1,000 columns. See
  [Pivot tables](../../tools/pivot-tables/).
- **One print:** at most 50,000 rows, 500,000 cells and 5,000 pages. See [Print](../../tools/print/).

## Formulas

- **Functions:** the engine calculates 561. 26 more need the network or another program, and always answer with
  an error that says why. See [Formula compatibility](../formulas/).
- **Many formulas over a very big table** are slow. One round of calculation may take 10 minutes. After that the
  cells show `#CALC!`. See [the measured times](/performance/#formulas).

## Undo

A change of more than 1,000,000 rows cannot be undone. Undo says so and changes nothing. Make a backup before
such a change.

## Agents

- **At once:** a change that can be undone as one step, deletes nothing, overwrites at most 1,000 filled cells,
  fills at most 1,000,000 empty ones and formats at most 500,000. The counts are for each person and workbook over
  ten minutes. Everything else waits for a person. On a team server every change waits until an owner allows more.
  See [What applies at once](../../agents-mcp/#what-applies-at-once).
- **Keys:** a key made with **Connect agent** covers every workbook in the same space and works for 90 days.
- **Reading:** a connection may read 1,000,000 rows and 1 GB in a day, unless the owner sets another limit.

## Known issues

The [releases page](/releases/) names the ones to know first, and links the full list of the release.
