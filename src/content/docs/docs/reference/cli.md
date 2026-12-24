---
title: CLI and configuration
description: Alephgrid server flags, environment variables and defaults.
---

`alephgrid --help` lists every option. The ones you'll reach for:

| Flag | Env | Default |
|------|-----|---------|
| `--data-dir` | `ALEPHGRID_DATA_DIR` | `./alephgrid-data` |
| `--host` / `--port` | `ALEPHGRID_HOST` / `ALEPHGRID_PORT` | `127.0.0.1` / `7878` |
| `--auth local\|accounts` | `ALEPHGRID_AUTH` | `local`: no sign-in, loopback only |
| `--public-url` | `ALEPHGRID_PUBLIC_URL` | how people reach the server (needed for SSO; https makes cookies Secure) |
| `--oidc-issuer`, `--oidc-client-id` | `ALEPHGRID_OIDC_*` (secret: `ALEPHGRID_OIDC_CLIENT_SECRET`) | no single sign-on |
| `--session-hours` | `ALEPHGRID_SESSION_HOURS` | 12 |
| `--session-idle-minutes` | `ALEPHGRID_SESSION_IDLE_MINUTES` | 120 minutes without use end a sign-in |
| `--features` | `ALEPHGRID_FEATURES` | more groups of screens to show: `review`, `governance`, `warehouses`, `teams` or `all` |
| `--backup-every` | `ALEPHGRID_BACKUP_EVERY` | no schedule; `6h` makes a backup every six hours while the server runs |
| `--master-key-file` | `ALEPHGRID_MASTER_KEY_FILE` | `.control/keys/master.key` in the data directory, made at the first start |
| `--space-storage`, `--space-workbooks`, `--space-jobs`, `--space-open-workbooks`, `--space-compute-memory` | `ALEPHGRID_SPACE_*` | no limits (admins can set them per space) |
| `--memory-budget` | `ALEPHGRID_MEMORY_BUDGET` | 80% of RAM (or of the container's limit), shared by all open workbooks; spills to disk beyond it |
| `--threads` | `ALEPHGRID_THREADS` | all cores |
| `--disk-reserve` | `ALEPHGRID_DISK_RESERVE` | 32MiB kept back so the server can still restart when the disk fills |
| `--idle-timeout` | `ALEPHGRID_IDLE_TIMEOUT` | 600 seconds without activity before a workbook's compute sleeps |
| `--profile name=MEM:THREADS[:dedicated]` | | extra compute sizes admins can grant to spaces |
| `--disable-sql` | `ALEPHGRID_DISABLE_SQL` | SQL allowed; when set, every operation that runs user-written SQL is refused |
| `--no-assistant` | `ALEPHGRID_NO_ASSISTANT` | assistant allowed; when set, nobody can add a key and no request goes to a model provider. Agents that connect over MCP are not affected |
| `--demo-rows N` | | generate a demo workbook |
| `alephgrid mcp --url URL --token agc_…` | `ALEPHGRID_URL`, `ALEPHGRID_AGENT_TOKEN` | connect an MCP client over stdio to a running server |

## Other commands

| Command | What it does |
|------|-----|
| `alephgrid open` | Opens the browser on a server that runs on this computer. That browser can change data |
| `alephgrid mcp --serve DIR` | Gives an agent a folder of workbooks over stdio, without a separate server |
| `alephgrid list`, `schema`, `query`, `result`, `tools`, `call` | An agent connection's tools, from scripts |
| `alephgrid health` | Says whether a server is up |
| `alephgrid diagnose` | Prints a report for a bug report |
| `alephgrid backup verify PATH` | Checks that a backup is whole |
| `alephgrid keys` | Replaces the server's keys |
| `alephgrid receipts verify FILE` | Checks an exported chain of receipts |

Every command and flag is in the repository's
[command line guide](https://github.com/alephgrid/alephgrid/blob/main/docs/CLI.md). When a page and
your build disagree, `--help` is right.
