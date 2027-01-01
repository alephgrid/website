---
title: ADBC drivers
description: Read a database through an ADBC driver that you name when you start Alephgrid. PostgreSQL and Flight SQL, what is checked, the limits, and every error.
---

ADBC is a standard way to read a database as Arrow data. Each kind of database has a **driver**: a library
made by somebody else, which you download yourself. Alephgrid can load drivers for two protocols:
PostgreSQL and Arrow Flight SQL.

## When to use it

Use it to read a database that has an **Arrow Flight SQL** endpoint. No other source in Alephgrid reads those.

For PostgreSQL, the built-in [Postgres](../postgres/) source is almost always better. It needs no driver, it can
read only the changed rows, and it can send changes back. Use the PostgreSQL driver only when you have a
reason to prefer ADBC.

Drivers for other databases do not work yet, because Alephgrid would not know how to check where they connect.

## Before you start

You need:

- the driver, a file such as `libadbc_driver_flightsql.so`, on the computer that runs Alephgrid. Alephgrid
  does not bring one and does not download one;
- the right to start or restart the server;
- a sign-in to the database that can only read.

:::caution
A driver is code that runs with the rights of the server's user. Name only a library you trust, and let only
an administrator change the file.
:::

## Allow the driver

No driver is allowed until you name it at the start:

```sh
alephgrid --adbc-driver lake=flight_sql:/opt/adbc/libadbc_driver_flightsql.so
```

The form is `NAME=PROTOCOL:PATH`:

- `NAME` is what people pick later. Use 1 to 40 letters, digits, `-` or `_`.
- `PROTOCOL` is `postgresql` or `flight_sql`.
- `PATH` is the full path of the library. The server does not start if there is no file.

Repeat the flag for more drivers, or put the list into `ALEPHGRID_ADBC_DRIVERS` with commas between. Until a
driver is named, ADBC stands under **Needs setup** in the dialog, with the flag to copy.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **ADBC**.
2. Choose the **Driver** by its name.
3. Fill in **Host**, and what your database needs of **Database or catalog**, **Port**, **User** and
   **Password**. For Flight SQL, the second field is the catalog, and the user may be empty.
4. Leave **Encryption** on and press **Connect**.
5. Choose a table, or switch to **A query**. Then choose **Live, read-only** or **Copy into the workbook**.
6. In **More options** you can name a **Key column (optional)**. A refresh then matches rows by it.
7. Press **Add to workbook**.

On a server with accounts, only an administrator of the server who also owns the space can add the
connection. Editors can then read tables through it.

## What you get

A connected table or a copy: see the [overview](../overview/#live-table-or-copy). Every refresh reads the whole
table. Columns arrive with their Arrow types. Durations and intervals become text, and PostgreSQL `numeric`
becomes a floating-point number.

To take a driver away, start the server without the flag. Its connections stop working. The rows that were read
stay in the workbook.

## Security

- **The library.** People choose a driver by its name. Nobody can send a path or a driver option.
- **The statements.** Alephgrid sends only `SELECT *` from a table that the driver itself listed. A query that
  you write runs in Alephgrid, over copies of the tables.
- **The process.** The driver is loaded in a separate process, without the server's environment variables and
  with a limit of ten minutes. That process is not a sandbox: it has the server's rights to files.
- **The password** is encrypted on your server, goes only to that process, and is removed from error messages.
- **Agents** read the table in the workbook. They cannot use the driver.

:::caution
The PostgreSQL driver connects to the address that Alephgrid checked. A **Flight SQL** driver looks the host
name up again, and the database may send it to other hosts. The check does not cover those. Use Flight SQL only
with databases you trust, and limit with a firewall where the server may connect.
:::

## Limits and known issues

- Not on Windows yet.
- Read only.
- 10,000,000 rows, and ten minutes for one read.
- A query over several tables reads them one after another, so they may not show the same moment.
- A connection cannot have a certificate of its own. The certificate must be one that the computer trusts.
- Showing the first rows starts to read the table, then stops. Some drivers fetch more than that.

## Errors you may see

When the server starts:

| Message | What to do |
|---|---|
| `--adbc-driver takes NAME=PROTOCOL:PATH, not "warehouse"` | Write all three parts |
| `--adbc-driver: the protocol of "x" is postgresql or flight_sql, not "mysql"` | Use one of the two protocols |
| `--adbc-driver: "x" needs the absolute path of a library that exists, not "rel.so"` | Write the path from `/`, and check that the file is there |
| `--adbc-driver names "x" twice` | Give each driver its own name |

In the app, besides [the common ones](../overview/#errors-you-may-see):

| Message | What to do |
|---|---|
| "This server has no ADBC driver named "x"; the person running it names the ones it may use" | The server was started without that driver. Add the flag again |
| "The driver could not be loaded …" | The library is for another system or processor, or a library that it needs is missing |
| "The source could not be reached …" | Check the host, the port and the encryption |
| "The source has several catalogs (…). Give one as the connection's database." | Fill in **Database or catalog** |
| "… add ADBC connections: only an administrator of this server can" | Ask an administrator |
| "… has more rows than a linked table holds (10000000); read less of it" | Read a view with fewer rows |

## Next

- [Connect your data](../overview/)
- [Postgres](../postgres/)
