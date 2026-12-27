---
title: Connect your data
description: Every source Alephgrid 0.6.0 can read, how to choose one, the difference between a copy and a connected table, refreshing, schedules and security.
---

Alephgrid reads files, databases and online services. Everything arrives as a **Table**: a block of
rows on a sheet of its own, which you can sort, filter and use in formulas. This page helps you choose
a source and explains what all of them share. Each source then has a page of its own.

## Which source to use

| Your data is in | Use | State in 0.6.0 |
|---|---|---|
| A CSV, Parquet, Arrow, JSON, XLSX or ODS file | [Files](../files/) | Ready |
| PostgreSQL | [Postgres](../postgres/) | Ready. Can send changes back |
| MySQL | [MySQL](../mysql/) | Ready. Read only |
| MariaDB | [MySQL](../mysql/) | Uses the MySQL source. Not tried with a real MariaDB server |
| A database with an Arrow Flight SQL endpoint | [ADBC](../adbc/) | Needs a driver. Read only |
| Amazon Redshift | [Redshift](../redshift/) | Experimental. Not tried with a real cluster |
| Snowflake | [Snowflake](../snowflake/) | Experimental. Not tried with a real account |
| BigQuery | [BigQuery](../bigquery/) | Experimental. Not tried with a real project |
| Salesforce | [Salesforce](../salesforce/) | Experimental. Not tried with a real org |
| A spreadsheet in Google Drive, OneDrive or SharePoint | [Online spreadsheets](../online-spreadsheets/) | Experimental. Not tried with real accounts |
| Parquet files in an S3 bucket | [S3](../s3/) | Experimental. A fresh install cannot read S3 yet |
| Iceberg, Lance, Athena or Databricks SQL, for an agent | [Lake connections](../lake-connections/) | Experimental. For agents only |

"Experimental" sources are hidden until the person who runs the server starts it with
`--features warehouses`. Until then they stand under **Needs setup** in the dialog. Check the first
table you read from one of them against the source.

If your database is not in this list, export the table to Parquet or CSV and [open the file](../files/).
Parquet keeps the column types. CSV does not.

## Open Get data

There are three ways in:

- In a workbook, choose **Data → Get data…**, or press the **Get data** button.
- On the home page, choose a source under **Data sources**. It opens in a new workbook.
- Press ⇧⌘K (Ctrl+Shift+K) and type `get data`.

The sources stand on the left. The one you chose is on the right. **Add to workbook** is at the bottom,
and nothing is added before you press it.

## Use a table or write a query

For Postgres, MySQL, Redshift and ADBC you can switch between **A table** and **A query**.

**A table** reads one table or view, whole.

**A query** reads the result of one `SELECT`. Use the table names without the schema:

```sql
SELECT region, sum(amount) AS total
FROM orders
GROUP BY region
```

:::caution
The query does not run on your database. Alephgrid copies every table it names, in full, and runs the
query over the copies. So write it in DuckDB's SQL, and do not expect it to make a very large table
small enough to read. For that, make a view in the database and read the view.
:::

**A query** is missing when the server runs with `--disable-sql`.

## Live table or copy

Before you add a database table, choose one of two:

| | **Live, read-only** | **Copy into the workbook** |
|---|---|---|
| Stays connected | Yes | No |
| Can be refreshed | Yes | No |
| You can type in it | No | Yes |
| Use it when | The source keeps changing and you want today's numbers | You want to clean, correct or model on the rows |

"Live" does not mean that values move while you watch. The rows are read into the workbook, and they
change when the table is refreshed. That is why a connected table stays fast to sort and filter, and
why it works when the database is down.

You can sort a live table, filter it and use it in formulas. In 0.6.0 **Add column** is off for a live table: to
calculate on every row, use an editable copy, or let the query make the column. If you type in a cell, Alephgrid says
"This table is connected to Postgres and is read-only."
You can change your mind later: **Make an editable copy** keeps the live table and adds a second one
that you can edit.

## Refresh and schedules

The name of the source stands at the right of the formula bar, with the time of the last read. Click it
to see everything you can do with the table.

- **Refresh now** reads the source again.
- **Refresh** sets a schedule: **Only when you ask**, **Every 15 minutes**, **Hourly**,
  **Every 6 hours**, or **Daily at** a time.
- **Data → Connected tables** lists every connected table of the workbook. There, **Schedule…** takes
  any number of minutes from 5 to 10,080, which is a week.
- **Data → Refresh all** refreshes the connected tables, then the tables kept from queries, then the
  pivot tables.

Good to know about schedules:

- They run only while Alephgrid runs. A laptop that sleeps does not refresh.
- A schedule acts as the person who set it. When that person loses access, it pauses until someone
  sets it again.
- When a refresh fails, the next try waits twice as long, up to a day.
- At most two scheduled refreshes run at a time.

If the columns at the source have changed, the refresh changes nothing and says so. Then add the table again.

**Disconnect…** ends the connection. The rows stay, and the table becomes an ordinary one.

## How much fits

| Limit | Value |
|---|---|
| Rows in one connected table | 10,000,000 |
| Data in one read (MySQL, Redshift, warehouses, online spreadsheets) | 16 GB |
| Connections one person can try | 10 a minute |

Files do not have the limit of 10,000,000 rows. For a larger table, export it to Parquet and
[open the file](../files/), or make a view that returns fewer rows.

## Security in short

- **Passwords** are encrypted with the server's master key and kept in its data folder. They are never
  shown again, never sent to a browser and never written to logs. The master key is in the same folder
  unless you move it (`.control/keys/master.key`), so protect that folder. On a shared server, keep the
  key elsewhere with `--master-key-file`: see [CLI and configuration](../../reference/cli/).
- **Use a sign-in that can only read.** Alephgrid writes to a source only if an owner turns write-back on,
  but the database is the right place to enforce it.
- **What leaves the machine.** The server signs in to the address you gave and reads. Rows go from the
  source to your server. They do not go to the Alephgrid project.
- **Private addresses** are refused, so that people on a shared server cannot use it to look around your
  network. The exception is a plain `alephgrid` on your own computer, which may reach Postgres, MySQL and
  Redshift on that computer and on private networks. In all other cases the person who runs the server
  allows it with `--allow-private-lake-endpoints`.
- **Agents** read a connected table like any other table, with the same limits. What they read goes to
  their model provider. They never see a password. They cannot add a connection, send SQL to your
  database, or send waiting edits. See [Agents over MCP](../../agents-mcp/).

Who may do what on a server with accounts: an **owner** of the space adds connections. An **editor**
adds tables from a connection that exists, and refreshes them. A **viewer** reads.

## From the command line

You can open files from the command line: `alephgrid orders.parquet`. There is no command that adds a
database connection. Use the app. The command line only sets what the server allows:

| Flag | What it does |
|---|---|
| `--allow-private-lake-endpoints` | Lets connections reach private networks and the server's own computer |
| `--adbc-driver NAME=PROTOCOL:PATH` | Allows one ADBC driver |
| `--features warehouses` | Shows the experimental sources |
| `--disable-sql` | Turns off SQL, and with it **A query** |

## Errors you may see

These can come from any database. Each source's page lists its own.

| Message | What to do |
|---|---|
| "This server does not connect to this address: it is on a private network, or on the server itself. To allow it, start the server with --allow-private-lake-endpoints." | Start the server with that flag, or use a public address |
| "No server was found at this host. Check the spelling, or your network." | Check the host name. If it is a name inside a company network, connect to the VPN first |
| "The host answered, but no database listens on this port. Check the host and the port." | Check the port, and that the database is running |
| "The database did not answer in time. Check the host and the port, and that a firewall lets this server in." | Add the server's address to the firewall or allow list of the database |
| "The database did not accept this user and password." | Try the same user and password with another client |
| "Without encryption, your password and data could be read on the way. Turn encryption on." | Set **Encryption** to **On** |
| "This database does not offer encryption. Turn it on at the database, or connect without encryption if the database is on your own network." | Turn on TLS at the database |
| "The database's certificate was not accepted. If it uses a certificate of its own, the connection needs that certificate. The host must be the name in it." | Paste the certificate into **Server certificate**, and use the host name that the certificate names |
| "The columns of shop.orders changed since it was linked; link it again to bring the new shape in" | Add the table again from **Get data**, then delete the old one |

## Next

- [Guide: from a database to a report](../../guides/database-to-report/): connect, refresh, print
- [Files](../files/)
- [Postgres](../postgres/)
- [Which tool for which job](../../which-tool/)
