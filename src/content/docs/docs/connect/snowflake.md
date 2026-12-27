---
title: Snowflake
description: Read a Snowflake table or view into a workbook. Experimental and not tried with a real account. The read-only role, signing in, limits and errors.
---

Read a table or a view of a Snowflake database into a workbook.

:::caution
This source is experimental. It has **not been tried with a real Snowflake account**. Compare the first table
with the source before you rely on it.
:::

## When to use it

Use it for a finished result of up to 10,000,000 rows that people want to work on in a spreadsheet. Every refresh
reads the whole table and uses your warehouse, so refresh once a day rather than every few minutes.

Do not use it for raw tables with billions of rows. Add them up in a view first, and read the view. For a large
table that you need once, unload it to Parquet and [open the file](../files/).

## Before you start

1. The person who runs the server starts it with `alephgrid --features warehouses`.
2. You need the **account identifier**, not the web address. It looks like `orgname-account`, or like
   `xy12345.us-east-2.aws` for an older account.
3. Make a role that can only read, and a user with that role:

   ```sql
   CREATE ROLE ALEPHGRID_READ;
   GRANT USAGE ON WAREHOUSE REPORTING TO ROLE ALEPHGRID_READ;
   GRANT USAGE ON DATABASE SALES TO ROLE ALEPHGRID_READ;
   GRANT USAGE ON SCHEMA SALES.PUBLIC TO ROLE ALEPHGRID_READ;
   GRANT SELECT ON ALL TABLES IN SCHEMA SALES.PUBLIC TO ROLE ALEPHGRID_READ;
   ```

4. Give that user a **programmatic access token**, or a **key pair**. The private key is a PEM text in the PKCS#8
   format, without a passphrase. Signing in with a password is not possible.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **Snowflake**.
2. Fill in **Account**, **Database**, **Warehouse**, **User**, and **Role (optional)**.
3. In **Sign in with**, choose **Access token** or **Private key**, and paste it.
4. Press **Connect**, then choose a table or a view.
5. Choose **Live, read-only** or **Copy into the workbook**. In **More options** you can name a **Key column
   (optional)**. A refresh then matches rows by it.
6. Press **Add to workbook**.

On a server with accounts, an owner of the space adds the connection. The command line cannot add one.

## What you get

A connected table or a copy: see the [overview](../overview/#live-table-or-copy). There is no **A query** for
Snowflake. Make a view for that. Keys that the table declares are used to match rows. Snowflake does not enforce
them.

## Security

The token or key is encrypted on your server. The server connects over HTTPS to your account's address at
`snowflakecomputing.com`. Agents read the table in the workbook. They never see the token and cannot send SQL to
Snowflake.

## Limits and known issues

- Not tried with a real account.
- 10,000,000 rows and 16 GB in one read. Every refresh reads everything.
- One statement may take 15 minutes.
- The program has code to send approved changes back to Snowflake. It has not been tried with a real account
  either, so leave write-back off for data that matters. The
  [guide in the repository](https://github.com/alephgrid/alephgrid/blob/main/docs/CHANGE_TARGETS.md) describes it.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for Snowflake:

| Message | What to do |
|---|---|
| "Account is the account identifier (orgname-account, or a locator such as xy12345.us-east-2.aws), not a URL" | Remove `https://` and `.snowflakecomputing.com` |
| "A key pair needs the Snowflake user" | Fill in **User** |
| "Snowflake has no table or view … this connection may read" | Grant `SELECT` to the role |
| "… has 48000000 rows; a linked table holds at most 10000000" | Read a view that adds the rows up |
| "Snowflake refused the statement: …" | The rest of the message comes from Snowflake |

## Next

- [Connect your data](../overview/)
- [BigQuery](../bigquery/)
