---
title: Salesforce
description: Read the records of a Salesforce object into a workbook. Experimental and not tried with a real org. Where the connection is added, signing in, limits and errors.
---

Read the records of one Salesforce object, such as `Account` or `Opportunity`, into a workbook.

:::caution
This source is experimental. It has **not been tried with a real Salesforce org**. Compare the first table with
the source before you rely on it.
:::

## When to use it

Use it to look at records next to other data, calculate on them, or find gaps in them. Records are read whole on
every refresh, so a daily schedule is better than one every few minutes.

For a list that you need once, export a report as CSV and [open the file](../files/).

## Before you start

1. The connection is added on the home page with spaces, which is hidden on your own computer. Start the server
   with both groups:

   ```sh
   alephgrid --features warehouses,teams
   ```

   A server with accounts shows the spaces already. There, `--features warehouses` is enough.

2. In Salesforce, make a **connected app** for API access, and a user that may only read the objects you need.
3. Choose how to sign in:

   | Credential | You need |
   |---|---|
   | `jwt_bearer` | The app's consumer key, the private key (PEM) of its certificate, and the username of the read user |
   | `client_credentials` | The app's consumer key and consumer secret |

## Add the connection

An owner of the space does this once:

1. On the home page, find the space in the list on the left. Right-click it, or press the button beside its name.
2. Choose **Lake connections…**, then **Add connection…**.
3. Choose **Salesforce** as the kind and press **Next**.
4. Give the connection a name, and fill in **My Domain host**, such as `acme.my.salesforce.com`.
5. In **Credential**, type `jwt_bearer` or `client_credentials`, and fill in the fields that belong to it. The
   others stay empty. So do all fields that begin with "Write".
6. Press **Add**, then **Test**. It lists the objects that the connection can read.

## Add a table

1. In a workbook, choose **Data → Get data…**, then **Salesforce**.
2. Choose the connection, then the object.
3. Choose **Live, read-only** or **Copy into the workbook**, and press **Add to workbook**.

## What you get

A connected table or a copy: see the [overview](../overview/#live-table-or-copy). Rows are matched by `Id`.

## Security

- Keys and secrets are encrypted on your server.
- The server connects only to your org's own host and to the Salesforce sign-in host.
- Agents read the table in the workbook. They never see a key and cannot query Salesforce.

## Limits and known issues

- Not tried with a real org.
- 10,000,000 records and 16 GB in one read. Every refresh reads everything.
- The program has code to send approved changes back, with special limits: over 200 records, the change is not all
  or nothing. It has not been tried with a real org either. The
  [guide in the repository](https://github.com/alephgrid/alephgrid/blob/main/docs/CHANGE_TARGETS.md) describes it.

## Errors you may see

[The common ones](../overview/#errors-you-may-see) are in the overview. These are for Salesforce:

| Message | What to do |
|---|---|
| "Instance is the org's My Domain host (….my.salesforce.com), not a URL" | Write only the host, without `https://` |
| "Jwt_bearer needs user (the read user's username)" | Fill in **Read user** |
| "Login_host is login.salesforce.com, test.salesforce.com or the instance" | Use one of these, or leave it empty |
| "Salesforce has no object … this connection may read" | Give the read user access to the object |
| "Salesforce's field "Region__c" is gone since … was linked; link it again" | Add the table again |

## Next

- [Connect your data](../overview/)
- [Online spreadsheets](../online-spreadsheets/)
