---
title: MySQL and MariaDB
description: Connect a MySQL table, view or query, read only. The user to make, how refreshes work, what each column type becomes, and every error you may see.
---

Read a table or a view of a MySQL database into a workbook and refresh it when you want. Nothing is ever
written to the database.

It was tried with MySQL 26.10. The same source is meant for MariaDB, but it has not been run against a real
MariaDB server. Compare the first table with the source.

## When to use it

Use it to look at, calculate on and report from rows that live in MySQL.

Another way is better when:

- the table has more than 10,000,000 rows: make a view with fewer rows, or export the table and
  [open the file](../files/);
- you want to correct values in the database: only [Postgres](../postgres/) takes changes back;
- the table is large and you want to refresh it every few minutes: every refresh reads the whole table.

## Before you start

You need the host, the port (3306 unless yours differs), the name of one database, and a user that can only
read:

```sql
CREATE USER 'alephgrid_read'@'%' IDENTIFIED BY 'choose-a-long-one';
GRANT SELECT, SHOW VIEW ON shop.* TO 'alephgrid_read'@'%';
```

`'%'` lets this user sign in from any address. If you know the address of the computer that runs Alephgrid,
write that instead.

The user must sign in with `caching_sha2_password`, `mysql_native_password` or `ed25519`. The first is the
standard one in MySQL 8. No driver has to be installed.

One connection reads one database. For a second database, add a second connection.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **MySQL**.
2. Fill in **Host**, **Database**, **User** and **Password**. Leave **Port** empty for 3306.
3. Leave **Encryption** on. If the database uses a certificate authority of its own, paste that certificate
   into **Server certificate (optional)**.
4. Press **Connect**, then choose a table. Its first rows appear. Or switch to **A query**: see
   [how queries work](../overview/#use-a-table-or-write-a-query).
5. Choose **Live, read-only** or **Copy into the workbook**.
6. If the table has no primary key but has a column that is different in every row, open **More options** and
   name it in **Key column (optional)**.
7. Press **Add to workbook**.

On a server with accounts, an owner of the space does steps 1 to 4 once. Editors then choose the saved
connection. There is no command that adds a connection.

## What you get

A connected table or a copy: the [overview](../overview/#live-table-or-copy) compares them, and explains
[refreshes and schedules](../overview/#refresh-and-schedules).

- Every refresh reads the **whole table**, from one snapshot. Rows are then matched by the key, so added,
  changed and deleted rows are all seen.
- Without a key, all rows of the table are replaced.
- Text keys: MySQL often treats `a` and `A` as equal, and Alephgrid does not. Check a text key that you
  choose yourself.

### What the types become

| MySQL or MariaDB | In the table |
|---|---|
| `TINYINT`, `SMALLINT`, `INT`, `BIGINT`, `YEAR` | Whole number |
| `BOOL` and `TINYINT(1)` | Whole number, because they can hold more than 0 and 1 |
| `BIT(1)` | True or false |
| `DECIMAL` up to 38 digits | Exact decimal. Longer ones become text |
| `FLOAT`, `DOUBLE` | Number |
| `DATE`, `DATETIME` | Date, or date and time. `0000-00-00` becomes empty |
| `TIMESTAMP` | Date and time with a zone, in UTC |
| `TIME` | Time. Text when a value is negative or over 24 hours |
| `CHAR`, `VARCHAR`, `TEXT`, `ENUM`, `SET`, `JSON` | Text |
| `BINARY`, `BLOB` | Text in hexadecimal |
| Geometry | Text (WKT) |

## Security

- The password is encrypted on your server, and never sent in the clear to a database that asks for it that
  way.
- Give the user `SELECT` on one database only, as above.
- Agents read the table in the workbook. They never see the password and never send SQL to MySQL.

:::caution
With **Encryption** off, somebody between the two computers can read the password. Turn it off only for a
database on your own computer or on a network you trust.
:::

Encryption can be off only for a plain `alephgrid` on your own computer, or when the server runs with
`--allow-private-lake-endpoints`.

## Limits and known issues

- Read only. To change values, use **Make an editable copy**. The changes stay in the workbook.
- 10,000,000 rows and 16 GB in one read, 64 MB in one row, and 30 minutes for one read.
- The list shows at most 1,000 tables, and has two minutes to load.
- Tables that use an engine without transactions, such as MyISAM, can change while they are read.
- MariaDB has not been tried.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for MySQL:

| Message | What to do |
|---|---|
| "… this user signs in with "…", which is not supported; use a user with caching_sha2_password, mysql_native_password or ed25519" | Make a user with one of these three |
| "… the server asked for the password in the clear, which is never sent; use a database user with its own password" | The user signs in through a directory service. Make a user with a password in MySQL |
| "Connected, but this sign-in cannot read any table. Ask the database's owner for read access." | Run the `GRANT` above. Check that it names the right database |
| "The table shop.events has more than 10000000 rows, the most a linked table holds" | Make a view with fewer rows |
| "The source holds more than 16 GB of data, the most one read takes; link a query with fewer rows or columns" | Read a view that leaves out wide columns |
| "The source took longer than 30 minutes to send its rows" | Read fewer rows, or run Alephgrid closer to the database |
| "… a value is larger than 64 MB" | Read a view without that column |
| "Some rows of shop.orders share a key or have none (id); add the table again with columns that tell its rows apart" | Choose another key. Several columns are allowed, with commas between them |

## Next

- [Connect your data](../overview/): copies, refreshes and schedules
- [Postgres](../postgres/)
- [Which tool for which job](../../which-tool/)
