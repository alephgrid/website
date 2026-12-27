---
title: Postgres
description: Connect a PostgreSQL table, view or query. Make a read-only user, refresh only what changed, send edits back in one transaction, and fix every error you may see.
---

Read a table or a view of a PostgreSQL database into a workbook, keep it fresh, and, if you want, send
corrections back.

## When to use it

Use it when the rows live in Postgres and people need to look at them, calculate on them or correct them
without writing SQL against the database.

Another way is better when:

- the table has more than 10,000,000 rows: make a view with fewer rows, or export to Parquet and
  [open the file](../files/);
- you need numbers that are right to the second: a connected table shows the rows of its last refresh;
- you need a certain driver, or Arrow data from end to end: see [ADBC](../adbc/).

## Before you start

You need:

- the host name, the port (5432 unless yours differs) and the name of the database;
- a network path from the computer that runs Alephgrid to the database. If the database has an allow list,
  add that computer's address;
- a user that can only read.

Make the user in Postgres. Here it may read two tables of the schema `sales`:

```sql
CREATE ROLE alephgrid_read LOGIN PASSWORD 'choose-a-long-one';
GRANT USAGE ON SCHEMA sales TO alephgrid_read;
GRANT SELECT ON sales.orders, sales.customers TO alephgrid_read;
```

Encryption is on, and the certificate of the server is checked. If your provider uses a certificate
authority of its own, download its certificate (a PEM file) before you start.

On a server with accounts, an owner of the space adds the connection. After that, every editor of the
space can use it.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **Postgres**.
2. Fill in **Host**, **Database**, **User** and **Password**. Leave **Port** empty for 5432. The host is only
   a name or an address, such as `db.example.com`: no `postgres://`, no port and no slash.
3. Leave **Encryption** on. If the host is this computer (`localhost`), it changes to **Off** by itself.
4. If you have a certificate file, open it in a text editor and paste all of it into
   **Server certificate (optional)**.
5. Press **Connect**. Alephgrid tries the connection. If it fails, nothing is kept. If it works, you see
   "Connected" and how many tables you can read.
6. Choose a table. Its first rows appear. With more than eight tables there is a search box, **Find a table**.
   To read the result of a `SELECT` instead, switch to **A query**: see
   [how queries work](../overview/#use-a-table-or-write-a-query).
7. Choose **Live, read-only** or **Copy into the workbook**.
8. For a live table that has a column with the time of the last change, open **More options** and name it in
   **Last-changed column (optional)**, for example `updated_at`. Refreshes are then much smaller.
9. Press **Add to workbook**. A large table can take a few minutes. With **Continue in background** you can
   go on working.

Next time, choose the saved connection in the list **Connection**. You do not type the password again.

There is no command that adds a connection. The command line only decides
[what the server allows](../overview/#from-the-command-line).

## What you get

**Live, read-only** gives a table that stays connected. You can sort it, filter it
and use it in formulas. In 0.6.0 **Add column** is off for such a table: to calculate on every row, use an
editable copy, or let the query make the column. **Copy into the workbook** gives an ordinary table that you can edit. The
[overview](../overview/#live-table-or-copy) compares them, and explains
[refreshes and schedules](../overview/#refresh-and-schedules).

### How a refresh reads

| The table has | A refresh reads |
|---|---|
| A primary key, and a last-changed column that you named | Only the rows changed since the last read. Everything, once a day |
| A primary key, on Postgres 13 or later | Only the rows changed since the last read, found by transaction id |
| Neither, or it is a view or a query | Everything |

After it reads changed rows, Alephgrid compares the number of rows with the database. When rows were deleted
there, the numbers differ, and it reads the whole table at once. To read everything yourself, choose
**Data → Connected tables → Read whole**.

The last-changed column must be a timestamp, a date or a whole number, and something in your database must
really update it, for example a trigger. A row whose column is not updated is missed until the next whole read.

## Send changes back

You can let people type in a connected table and send the changes to Postgres. This is called
**write-back**. It is off until an owner turns it on for that table. Nothing is sent while you type. You review
the changes, then send them in one transaction.

### Set it up once

The table needs a primary key. Views and queries cannot be written.

1. Make a second user, which may write to that table:

   ```sql
   CREATE ROLE alephgrid_write LOGIN PASSWORD 'choose-another-one';
   GRANT USAGE ON SCHEMA sales TO alephgrid_write;
   GRANT SELECT, INSERT, UPDATE, DELETE ON sales.orders TO alephgrid_write;
   ```

2. Make the marker table. Every write adds one row to it in the same transaction, so that no change can be
   applied twice, even after a crash:

   ```sql
   CREATE SCHEMA alephgrid;
   CREATE TABLE alephgrid.applied (
     workbook text NOT NULL, changeset text NOT NULL, attempt text NOT NULL,
     digest text NOT NULL, xid text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (workbook, changeset));
   GRANT USAGE ON SCHEMA alephgrid TO alephgrid_write, alephgrid_read;
   GRANT SELECT, INSERT ON alephgrid.applied TO alephgrid_write;
   GRANT SELECT ON alephgrid.applied TO alephgrid_read;
   ```

3. In the workbook, click the source's name at the right of the formula bar and choose
   **Turn on write-back…**. Alephgrid asks for the write user. If the marker table is missing, it shows these
   statements. **Create it for me** runs them with the write user, which works only if that user may create a
   schema in the database. The user made above may not, so run the statements yourself and press
   **I created it**.

The write user also needs the right to make temporary tables. Postgres gives it to everyone unless
somebody took it away.

### Send

1. Type, add rows at the end, or delete rows. What you changed is marked and waits in the workbook.
   Formulas, sorts, filters and agents still use the values from Postgres.
2. Press **Review and send**. You see every changed cell, new row and deleted row.
3. Press the button that sends them. All of them are written, or none.

:::caution
Sending changes Postgres at once. Undo in Alephgrid does not take it back.
:::

**If somebody else changed the same row in the meantime**, nothing is sent. You see both values. Choose
**Keep mine** or **Keep Postgres value** for each one, then send again. **Discard** drops what waits.

A refresh keeps what waits. If the space has an approval rule, another person may have to approve first.

## Security

- Both passwords are encrypted on your server, apart from each other. The write password is opened only to
  test the sign-in, to make the marker table and to send changes that a person approved.
- The password goes to the database only over an encrypted connection, unless you turn encryption off. That
  is possible for a plain `alephgrid` on your own computer, or with `--allow-private-lake-endpoints`.
- The rows are copied into the workbook. Whoever may open the workbook may read them, also when they have no
  account in Postgres. Give the read user only the tables you want to share.
- **Agents** read the table in the workbook. They never see a password, never send SQL to Postgres, and
  cannot send or change what waits. On a server started with `--features governance`, an agent can propose a
  change to a table with write-back. It is written to Postgres only after a person approves it.

## Limits and known issues

- 10,000,000 rows in one connected table. The source has 30 minutes to send them.
- `numeric(12,2)` and other decimals of up to 38 digits stay exact. Plain `numeric`, without a size, becomes a
  floating-point number, so very long values lose digits.
- At most 50,000 cells can wait in one table, and one change can write at most 100,000 rows.
- You cannot edit the primary key of an existing row. Delete the row and add a new one.
- One connection reads one database.
- A calculated column is never sent. Only the columns of the source are.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for Postgres:

| Message | What to do |
|---|---|
| "Connected, but this sign-in cannot read any table. Ask the database's owner for read access." | Run the two `GRANT` statements above. `USAGE` on the schema is easy to forget |
| "Signing in to the source: database "shop" does not exist (SQLSTATE 3D000)" | Check the name. Names in Postgres can be case-sensitive |
| "Host "db.example.com/shop" is not a host name or IP address (give the scheme, port and database in their own fields)" | Type only the host in **Host** |
| "… is text; changed rows are read by a timestamp, date or whole-number column" | Name another last-changed column, or leave it empty |
| "`sales.events` has 48000000 rows; a linked table holds at most 10000000" | Make a view with fewer rows, or use a [file](../files/) |
| "The columns of … changed since it was linked; link it again to bring the new shape in" | Add the table again, then delete the old one |
| "This Table is being refreshed already" | Wait for the refresh that runs, or cancel it |
| "… has no primary key; changes are written back only to tables with one" | Add a primary key in Postgres |
| "The source has no table alephgrid.applied, which makes every write-back happen at most once. …" | Make the marker table, as above |
| "The source moved since this change was reviewed …" | Nothing was written. Refresh the table and make the change again |
| "The source's marker table alephgrid.applied is gone, or the write user may no longer insert into it, so nothing was written …" | Make the table again, or give the rights back |

## Next

- [Guide: from a database to a report](../../guides/database-to-report/), with a sample database
- [Connect your data](../overview/): copies, refreshes and schedules
- [Table formulas](../../table-formulas/): formulas that read a connected table
- [Agents over MCP](../../agents-mcp/)
