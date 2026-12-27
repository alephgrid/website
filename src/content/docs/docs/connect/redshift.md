---
title: Amazon Redshift
description: Read tables, views and queries from Amazon Redshift. Experimental, read only, and not tried with a real cluster yet.
---

Read a table or a view of Amazon Redshift into a workbook.

:::caution
This source is experimental. It follows Amazon's documentation, but it has **not been tried with a real
cluster**. Compare the first table with the source before you rely on it.
:::

## When to use it

Use it for a table of results, such as sales for each day and shop, that people want to work on. It is
read only.

Do not use it to bring in a whole fact table. The limit is 10,000,000 rows, and every refresh reads
everything. Make a view that adds the rows up, and read the view. For a large table that you need once, export
it to Parquet and [open the file](../files/).

## Before you start

1. The person who runs the server starts it with the flag that shows experimental sources:

   ```sh
   alephgrid --features warehouses
   ```

2. Make a user that can only read:

   ```sql
   CREATE USER alephgrid_read PASSWORD 'md5…';
   GRANT USAGE ON SCHEMA sales TO alephgrid_read;
   GRANT SELECT ON ALL TABLES IN SCHEMA sales TO alephgrid_read;
   ```

   The password must be stored as **MD5**. Alephgrid cannot sign in as a user whose password Redshift keeps
   as SHA-256. Signing in with IAM is not supported.

3. Allow the address of the computer that runs Alephgrid in the security group of the cluster or workgroup.

No driver has to be installed.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **Redshift**.
2. Fill in the host of the cluster or workgroup, such as `name.id.region.redshift.amazonaws.com`, the
   **Database**, the **User** and the **Password**. Leave **Port** empty for 5439.
3. Press **Connect**, then choose a table, or switch to **A query**.
4. Choose **Live, read-only** or **Copy into the workbook**. In **More options** you can name a
   **Key column (optional)**.
5. Press **Add to workbook**.

On a server with accounts, an owner of the space adds the connection. The command line only shows the
source. It cannot add a connection.

## What you get

A connected table or a copy: see the [overview](../overview/#live-table-or-copy).

- Every refresh reads the whole table, in one read-only transaction.
- Redshift does not enforce primary keys. After each read, Alephgrid checks that the key is different in
  every row. If a declared key is not, the table is added without one.
- A query runs in Alephgrid over copies of the tables it names, not in Redshift.
- Whole numbers, `REAL`, `DOUBLE PRECISION`, `BOOLEAN`, `DATE`, `TIMESTAMP` and `DECIMAL` keep their kind.
  `TIMESTAMPTZ` is read in UTC. `SUPER` becomes JSON text. `TIMETZ`, `VARBYTE`, `GEOMETRY`, `HLLSKETCH` and
  intervals become text.

## Security

The password is encrypted on your server. Encryption to the cluster is on, and its certificate is checked.
Agents read the table in the workbook. They never see the password and never send SQL to the cluster. More is
in the [overview](../overview/#security-in-short).

## Limits and known issues

- Not tried with a real cluster.
- Read only.
- 10,000,000 rows and 16 GB in one read, and 30 minutes for one read. The list shows at most 1,000 tables.
- A paused cluster does not answer. A schedule then fails, and tries again later.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for Redshift:

| Message | What to do |
|---|---|
| "This database user's password is kept as SHA-256, which this server cannot sign in with; make a user for it with an MD5 password (CREATE USER … PASSWORD 'md5…')" | Make a user with an MD5 password |
| "… has 48000000 rows; a linked table holds at most 10000000" | Read a view that adds the rows up |
| "Some rows of … share a key or have none …; add the table again with columns that tell its rows apart" | Choose other key columns |
| "The source took longer than 30 minutes to send its rows" | Read fewer rows |

## Next

- [Connect your data](../overview/)
- [Snowflake](../snowflake/) and [BigQuery](../bigquery/)
