---
title: Online spreadsheets
description: Read a range of cells from a spreadsheet in Google Drive, OneDrive or SharePoint as a table. Experimental and not tried with real accounts. Setup, limits and errors.
---

Read a range of cells from a spreadsheet that lives in Google Drive, OneDrive or SharePoint, as a table that you
can refresh. In the app, the two sources are called **Google Sheets** and **Excel online**.

:::caution
Both sources are experimental. They have **not been tried with real accounts**. They need more setup than other
sources, by the person who runs the server.
:::

## When to use it

Use it when colleagues keep a list up to date in an online spreadsheet, and you want that list in Alephgrid again
every day.

If you need the list only once, download it as CSV or XLSX and [open the file](../files/). That takes a minute and
needs no setup.

## Before you start

**The range.** Its first row must hold the column names. Every column needs a name, and no name may come twice. One
column must be a key: filled in every row, and different in every row. Leave the last row number off, as in `A1:F`,
so that new rows are read too.

**The server.** The connection is added on the home page with spaces. On your own computer, start with both groups:

```sh
alephgrid --features warehouses,teams
```

**The sign-in.** There are two ways:

| Way | Works for | What the operator sets up |
|---|---|---|
| `service_account` | Google Drive | Nothing. You make a service account in Google Cloud, share the spreadsheet with its email address, and paste its JSON key |
| `oauth` | Both | An app registered at Google or Microsoft, and a public address |

For `oauth`, register one app at the provider with the redirect address
`<public URL>/api/lake/oauth/callback`, and start the server with `--public-url` and these flags:

| Provider | Flags |
|---|---|
| Google | `--google-oauth-client-id`, `--google-oauth-client-secret` |
| Microsoft | `--microsoft-oauth-client-id`, `--microsoft-oauth-client-secret`, and `--microsoft-oauth-tenant` for one tenant only |

## Add the connection

One connection is for one spreadsheet. An owner of the space adds it:

1. On the home page, right-click the space in the list on the left, or press the button beside its name.
2. Choose **Lake connections…**, then **Add connection…**, then the kind.
3. For Google, give the **Spreadsheet id**: the part of the address between `/d/` and `/edit`. For Microsoft, give
   the **Workbook item id**, and leave **Drive** empty for the OneDrive of the account.
4. In **Credential**, type `oauth` or `service_account`. Leave the "Write" field empty.
5. Press **Add**. For `oauth`, press **Connect account…** and agree in the new tab.
6. Press **Test**.

## Add a table

1. In a workbook, choose **Data → Get data…**, then the source and its connection.
2. Choose the sheet, and fill in **Cell range, column names first**, for example `A1:F`.
3. Open **More options** and name the **Key column**.
4. Press **Show the first rows**. If they look right, choose **Live, read-only** or **Copy into the workbook**, and
   press **Add to workbook**.

## What you get

A connected table or a copy: see the [overview](../overview/#live-table-or-copy). A column where every value is a
number becomes a number column. One where every value is true or false becomes true/false. All others are text. There is
no date type, so look at your date columns first. Every refresh reads the whole range.

## Security

- The key, or the lasting sign-in of the account, is encrypted on your server.
- With `oauth`, the server asks for read access. It asks for write access only if you press
  **Connect for write-back…**. For Microsoft, read access covers all files that the account can read. Use an account
  that sees little.
- Agents read the table in the workbook. They never see a key and cannot open the spreadsheet.

## Limits and known issues

- Not tried with real accounts.
- Dates do not arrive as dates. Depending on the service and the cell, you get text or the number of the day.
- The program has code to send approved changes back. Neither service can promise that nobody edits a cell at the
  last moment, and such an edit is overwritten. Leave write-back off for lists that people edit all day. The
  [guide in the repository](https://github.com/alephgrid/alephgrid/blob/main/docs/CHANGE_TARGETS.md) has the details.

## Errors you may see

| Message | What to do |
|---|---|
| "Fill in the cell range, for example A1:F." | Give the range |
| ""A:F" is not a cell range like A1:F or A1:F200 (the first row holds the column names)" | Start with a cell, such as `A1` |
| "The header row has no name in column C; every column of the range needs one" | Fill in the name, or choose fewer columns |
| "The header row names "Total" twice" | Rename one of them |
| "Row 14 has an empty key; every row of a linked range needs a key" | Fill in the key in that row |
| "The key 1007 appears twice (row 32); keys of a linked range must be distinct" | Correct the double row, or use another key |
| "Connecting an account needs --public-url (where the provider sends people back)" | The operator starts the server with `--public-url` |
| "The consent took too long; start it again" | Press **Connect account…** again |
| "The provider gave no refresh token; remove this server's access in the account's settings and connect again" | Do that, then connect again |

## Next

- [Connect your data](../overview/)
- [Files](../files/)
