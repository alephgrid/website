---
title: BigQuery
description: Read a BigQuery table or view into a workbook with a service account. Experimental and not tried with a real project. Setup, limits and errors.
---

Read a table or a view of a Google Cloud project's BigQuery datasets into a workbook.

:::caution
This source is experimental. It has **not been tried with a real project**. Compare the first table with the
source before you rely on it.
:::

## When to use it

Use it for a finished result of up to 10,000,000 rows. BigQuery may bill you for the data that each read scans,
and every refresh reads the whole table, so choose a schedule with care.

For larger tables, add the rows up in a view and read the view, or export to Parquet and
[open the file](../files/).

## Before you start

1. The person who runs the server starts it with `alephgrid --features warehouses`.
2. In Google Cloud, make a **service account** that can only read: the role BigQuery Data Viewer on the datasets,
   and BigQuery Job User on the project.
3. Make a JSON key for it and download the file.
4. Note the project id, such as `my-project-123`, and the location of the datasets, such as `US` or `EU`.

## Connect in the app

1. In a workbook, choose **Data → Get data…**, then **BigQuery**.
2. Fill in **Project**. Change **Location** if your datasets are not in `US`.
3. Open the key file in a text editor and paste all of it into **Service account key (JSON)**.
4. Press **Connect**, then choose a table or a view.
5. Choose **Live, read-only** or **Copy into the workbook**. In **More options** you can name a **Key column
   (optional)**.
6. Press **Add to workbook**.

On a server with accounts, an owner of the space adds the connection. The command line cannot add one.

## What you get

A connected table or a copy: see the [overview](../overview/#live-table-or-copy). There is no **A query** for
BigQuery. Make a view for that.

## Security

The key is encrypted on your server. Delete the downloaded file when you are done. The server talks to Google over
HTTPS. Agents read the table in the workbook. They never see the key and cannot send SQL to BigQuery.

## Limits and known issues

- Not tried with a real project.
- 10,000,000 rows and 16 GB in one read. Every refresh reads everything.
- One statement may take 15 minutes.
- The program has code to send approved changes back to BigQuery. It has not been tried with a real project
  either, so leave write-back off for data that matters. The
  [guide in the repository](https://github.com/alephgrid/alephgrid/blob/main/docs/CHANGE_TARGETS.md) describes it.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for BigQuery:

| Message | What to do |
|---|---|
| "Project is a Google Cloud project id" | Use the id, not the project's display name |
| "BigQuery has no table … this connection may read" | Give the service account access to the dataset |
| "The result has 48000000 rows; a linked table holds at most 10000000" | Read a view that adds the rows up |
| "BigQuery refused the job: …" | The rest of the message comes from Google. Often the location is wrong, or the role to run jobs is missing |

## Next

- [Connect your data](../overview/)
- [Snowflake](../snowflake/)
