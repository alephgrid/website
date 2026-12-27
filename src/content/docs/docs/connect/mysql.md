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
GRANT SELECT ON shop.* TO 'alephgrid_read'@'%';
```

`SELECT` is enough for tables and for views.

`'%'` lets this user sign in from any address. If you know the address of the computer that runs Alephgrid,
write that instead.

The user must sign in with `caching_sha2_password`, `mysql_native_password` or `ed25519`. The first is the
standard one since MySQL 8. No driver has to be installed.

Encryption is on, and the certificate of the server is checked. The certificate must name the host that you
type. The one that MySQL makes for itself at its first start does not name a host, so it is not accepted, also
not when you paste its `ca.pem`. Give the database a certificate for its host name.

A plain `alephgrid` on your own computer needs no flag to reach a database on that computer. A server with
accounts, or one started with `--unsafe-trust-loopback`, reaches such an address, or one on a private network,
only when it also runs with `--allow-private-lake-endpoints`.

One connection reads one database. For a second database, add a second connection.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **MySQL**.
2. Fill in **Host**, **Database**, **User** and **Password**. Leave **Port** empty for 3306. The host is only
   a name or an address, such as `db.example.com`: no `mysql://`, no port and no slash.
3. Leave **Encryption** on. If the host is this computer (`localhost`), it changes to **Off** by itself. If the
   database uses a certificate authority of its own, paste that certificate (the text of its PEM file) into
   **Server certificate (optional)**.
4. Press **Connect**. Alephgrid tries the connection. If it fails, nothing is kept. If it works, you see
   "Connected" and how many tables you can read.
5. Choose a table. Its first rows appear. With more than eight tables there is a search box, **Find a table**.
   To read the result of a `SELECT` instead, switch to **A query**: see
   [how queries work](../overview/#use-a-table-or-write-a-query).
6. Choose **Live, read-only** or **Copy into the workbook**.
7. If the table has no primary key but has a column that is different in every row, open **More options** and
   name it in **Key column (optional)**. If only several columns together are different, write them with commas
   between them.
8. Press **Add to workbook**.

Next time, choose the saved connection in the list **Connection**. You do not type the password again.

On a server with accounts, an owner of the space adds the connection once. Editors then choose the saved
connection. There is no command that adds a connection.

## What you get

A connected table or a copy: the [overview](../overview/#live-table-or-copy) compares them, and explains
[refreshes and schedules](../overview/#refresh-and-schedules).

- Every refresh reads the **whole table**, from one snapshot. Rows are then matched by the key, so added,
  changed and deleted rows are all seen.
- Without a key, all rows of the table are replaced. The message then counts all rows, not only
  what changed. A view and a query have no key. For a view, you can name one in **Key column (optional)**.
- When a refresh fails, the table keeps the rows of the last read. Click the source's name at the right of the
  formula bar to see why it failed.
- Text keys: MySQL often treats `a` and `A` as equal, and Alephgrid does not. Check a text key that you
  choose yourself.

### What the types become

| MySQL or MariaDB | In the table |
|---|---|
| `TINYINT`, `SMALLINT`, `MEDIUMINT`, `INT`, `BIGINT`, also `UNSIGNED`, and `YEAR` | Whole number |
| `BOOL` and `TINYINT(1)` | Whole number, because they can hold more than 0 and 1 |
| `BIT(1)` | True or false. A longer `BIT` becomes a whole number |
| `DECIMAL` up to 38 digits | Exact decimal. Longer ones become text |
| `FLOAT`, `DOUBLE` | Number. A `FLOAT` gets extra digits: 1.1 shows as 1.10 in the cell, but the value is 1.100000023841858 |
| `DATE`, `DATETIME` | Date, or date and time. `0000-00-00` becomes empty |
| `TIMESTAMP` | Date and time with a zone, in UTC |
| `TIME` | Time. If one value is negative or over 24 hours, the whole column becomes text |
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

Encryption can be off only for a plain `alephgrid` on your own computer that reaches a database on that
computer or on a private network, or when the server runs with `--allow-private-lake-endpoints`.

## Limits and known issues

- Read only. To change values, use **Make an editable copy**. The changes stay in the workbook.
- 10,000,000 rows and 16 GB in one read, about 32 MB in one row, and 30 minutes for one read. A `BLOB` counts
  twice, because it arrives as hexadecimal text.
- The list shows at most 1,000 tables, by name, and does not say when there are more. **A query** can read the
  others. The list and the first rows have two minutes to load.
- If a `TIME` column came in as a time, and a value that is negative or over 24 hours is added later, every
  refresh fails. Add the table again: the column is then text.
- Tables that use an engine without transactions, such as MyISAM, can change while they are read.
- MariaDB has not been tried.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for MySQL:

| Message | What to do |
|---|---|
| "The database did not accept this user and password." | Try them with another client. If the user was made with `REQUIRE SSL`, set **Encryption** to **On** |
| "Signing in to the source: this user signs in with "sha256_password", which is not supported; use a user with caching_sha2_password, mysql_native_password or ed25519" | First check the spelling of **User**: MySQL can also answer this way when it has no such user. If the name is right, make a user with one of the three |
| "There is no database shop, or this user may not read it." | Check the name of the database. If it is right, run the `GRANT` above |
| "Connected, but this sign-in cannot read any table. Ask the database's owner for read access." | The database is empty, or the user may read none of its tables. Check that you typed the right database |
| "Reading the source: SELECT command denied to user … (MySQL error 1142)" | The user may see the table but not read it. Give it `SELECT` |
| "The source did not answer within 10 s" | Check the host and the port, and that a firewall lets the server in |
| "Ca_cert is one or more PEM certificates (-----BEGIN CERTIFICATE-----)" | Paste the whole text of the PEM file into **Server certificate (optional)** |
| "… the server asked for the password in the clear, which is never sent; use a database user with its own password" | The user signs in through a directory service. Make a user with a password in MySQL |
| "The table shop.events has more than 10000000 rows, the most a linked table holds" | Make a view with fewer rows |
| "The source holds more than 16 GB of data, the most one read takes; link a query with fewer rows or columns" | Read a view that leaves out wide columns |
| "Reading the source: Query execution was interrupted, maximum statement execution time exceeded (MySQL error 3024)" | The first rows took more than two minutes, or the whole read more than 30. Read a table instead of a slow view, or fewer rows |
| "Invalid Input Error: "maximum_object_size" of 16777216 bytes exceeded while reading file …" | One row is larger than about 32 MB. Read a view without the large column |
| "Reading the source: Input/output error: …", with "bytes remaining on stream" or "Packet is larger than max_allowed_packet" | One row is larger than 64 MB. Read a view without the large column |
| "Shop.orders has no column "ref" to use as the key" | Check the spelling in **Key column (optional)** |
| "Some rows of shop.orders share a key or have none (id); add the table again with columns that tell its rows apart" | Choose another key. Several columns are allowed, with commas between them |
| "Conversion Error: time field value out of range: …" | A `TIME` column now has a value that is negative or over 24 hours. Add the table again, then delete the old one |
| "MySQL has no table shop.orders, or this user may not read it." | The table was renamed or deleted, or the right to read it was taken away |

## Next

- [Connect your data](../overview/): copies, refreshes and schedules
- [Postgres](../postgres/)
- [Which tool for which job](../../which-tool/)
