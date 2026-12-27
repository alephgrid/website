---
title: CLI and configuration
description: The commands of the alephgrid program, the server flags with their environment variables and defaults, and how to set memory, sign-in, backups and Python.
---

```sh
# start the server and open the browser
alephgrid
# the same, with these files in a new workbook
alephgrid sales.csv budget.xlsx
# give an agent a folder of workbooks
alephgrid mcp --serve ./my-data
```

`alephgrid --help` prints the flags of your version, and `alephgrid --version` its number.

This page explains the options most people need. [Every server option](../options/) lists all 110, in the words of
the help text.

## How to set an option

Most flags can also be set in the environment. The name is `ALEPHGRID_` and the flag in capitals, with `_` for `-`:
`--data-dir` is `ALEPHGRID_DATA_DIR`. When both are given, the flag wins. Flags marked **flag only** have no variable.

Put passwords and secrets in the environment, not in flags. Other programs on the computer can see flags.

Sizes are written as `512MiB` or `8GB`, and intervals as `30m`, `6h` or `1d`.

## Start the server

| Flag | Default | Meaning |
|---|---|---|
| `--data-dir DIR` | `./alephgrid-data` | Where workbooks are stored |
| `--host ADDRESS` | `127.0.0.1` | The network address to listen on. `0.0.0.0` serves your network |
| `--port PORT` | `7878` | The port |
| `--auth local\|accounts` | `local` | `local` has no sign-in and is for your own computer. `accounts` asks people to sign in |
| `--public-url URL` | none | The address people use. Needed for single sign-on |
| `--no-browser` | off | Do not open a browser |
| `--features LIST` | none | More screens to show: `review`, `governance`, `warehouses`, `teams` or `all` |
| `--time-zone NAME` | your computer's, or `UTC` on a server | The time zone of `TODAY()` and `NOW()`, such as `Asia/Kolkata` |
| `--disable-sql` | off | Refuse all SQL that people write |
| `--no-assistant` | off | Turn the built-in assistant off. Agents you connect are not affected |
| `--demo-rows N` | none | Make a sample workbook with N made-up flights. Flag only |

## Memory, disk and time

| Flag | Default | Meaning |
|---|---|---|
| `--memory-budget SIZE` | 80% of memory | Database memory that all open workbooks share. Work that needs more uses the disk |
| `--threads N` | all cores | Database threads that all open workbooks share |
| `--temp-budget SIZE` | `64GiB` | Disk for temporary files and uploads, half each. Raise it to export or sort very large Tables |
| `--disk-reserve SIZE` | `32MiB` | Disk kept back, so that the server can restart when the disk is full |
| `--min-workbook-memory SIZE` | `256MiB` | The least memory for an open workbook |
| `--idle-timeout SECONDS` | `600` | Close a workbook after this long without work. Its data stays |
| `--make-room-after SECONDS` | `30` | On a full server, close a workbook not used for this long, to make room for another |
| `--request-timeout SECONDS` | `30` | Longest time for a read or an edit |
| `--job-timeout SECONDS` | `3600` | Longest time for an import, query, sort or export |
| `--max-upload SIZE` | `100GiB` | Largest file |
| `--profile ID=MEMORY:THREADS` | none | Another size that a workbook can get, such as `large=4GiB:4`. Flag only |

## Sign-in

| Flag | Default | Meaning |
|---|---|---|
| `--session-hours N` | `12` | Hours a sign-in lasts |
| `--session-idle-minutes N` | `120` | Minutes without use that end a sign-in |
| `--step-up-minutes N` | `60` | Deciding on an agent's change, and changing roles, need a sign-in at most this old. `0` turns this off |
| `--oidc-issuer URL`, `--oidc-client-id ID` | none | Single sign-on with OpenID Connect. The secret goes in `ALEPHGRID_OIDC_CLIENT_SECRET` |
| `--oidc-join invite\|any` | `invite` | Who may join with single sign-on |
| `--reset-password EMAIL` | none | Set a new password for a person, then exit. Flag only |

To make the first administrator without the setup code, set `ALEPHGRID_BOOTSTRAP_EMAIL` and
`ALEPHGRID_BOOTSTRAP_PASSWORD`.

:::danger
`--unsafe-no-auth` serves a network without sign-in. Everyone who reaches the port can read, change and delete every
workbook.
:::

## Limits for each space

`--space-storage`, `--space-workbooks`, `--space-jobs`, `--space-open-workbooks` and `--space-compute-memory` limit what
a space can use. There are no limits by default. An administrator can set others for one space.

## Backups

| Flag | Default | Meaning |
|---|---|---|
| `--backup-every INTERVAL` | only when asked | Make a backup this often while the server runs |
| `--backup-dir DIR` | `.backups` in the data folder | Where those backups go. Use another disk |
| `--backup-keep N` | `5` | How many to keep |
| `--backup-to DIR` | none | With the server stopped: back up into this new folder, then exit. Flag only |
| `--restore-from DIR` | none | Restore into an empty `--data-dir`, then exit. Flag only |

Backups can also be copied to an S3-compatible store. See [Operations](../../operations/#backups-and-restore).

## Python functions

| Flag | Default | Meaning |
|---|---|---|
| `--python-runtime DIR` | none | A runtime made with `alephgrid python-runtime create`. Without one, Python functions do not run |
| `--python-timeout SECONDS` | `30` | Longest time for a run |
| `--python-memory SIZE` | `512MiB` | Most memory for a run |
| `--python-workers N` | `2` | How many run at once |

See [Python functions](../../python-functions/).

## Agents

| Flag | Default | Meaning |
|---|---|---|
| `--agent-read-rows-per-day N` | `1000000` | Rows that one agent connection may read in a day. `0` is no limit |
| `--agent-read-bytes-per-day N` | `1000000000` | The same, in bytes |
| `--allow-static-agent-tokens-remote` | off | Accept agent keys from other computers |

## Other commands

| Command | What it does |
|---|---|
| `alephgrid open` | Opens the browser on a server that runs on this computer. That browser can change data |
| `alephgrid mcp` | Connects an agent over standard input and output. `--url` and `--token` name a running server; `--serve DIR` needs none |
| `alephgrid wrap -- COMMAND` | Records the tool calls between an agent and another MCP server |
| `alephgrid list`, `schema`, `query`, `result`, `tools`, `call` | The tools of an agent connection, for scripts |
| `alephgrid health` | Says whether a server is up |
| `alephgrid diagnose` | Prints a report for a bug report |
| `alephgrid backup verify PATH` | Checks that a backup is whole |
| `alephgrid keys` | Replaces the server's keys. Stop the server first |
| `alephgrid receipts`, `evidence`, `assurance`, `witness` | Check and export the records of what was changed and approved |
| `alephgrid extensions install` | Downloads the database extensions that S3, Iceberg and Lance connections need |
| `alephgrid python-runtime create` | Makes the runtime for Python functions |

:::note[Known limit]
When it was last tried, the download of `alephgrid extensions install` answered "not found". A new S3, Iceberg or Lance
connection may not get the extension it needs.
:::

These are the options most people need. The
[command line guide](https://github.com/alephgrid/alephgrid/blob/main/docs/CLI.md) has all of them, also for database
drivers, mail notices, master keys, receipts and clusters.
