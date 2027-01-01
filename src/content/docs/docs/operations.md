---
title: Operations
description: Keep an Alephgrid server running. What is on disk, backups you can restore, upgrades, what survives a crash or a full disk, and memory for each workbook.
---

This page is for the person who keeps a server running. It also works for one computer. Setting a server up is on
[Self-hosting](../self-hosting/).

Alephgrid is one program and one folder. It needs no other service. We ran the commands on this page with version 0.6.0 on a
Mac (Apple M2, 8 GB). `DATA` stands for your data folder.

| You want to | Read |
|---|---|
| Not lose anything | [Backups and restore](#backups-and-restore) |
| Install a new version | [Upgrades and rollback](#upgrades-and-rollback) |
| Know what a crash or a full disk does | [What survives what](#what-survives-what) |
| Let more people work at once | [Memory and compute](#memory-and-compute) |
| See if the server is well | [Is the server well?](#is-the-server-well) |

## What is on disk

Everything is in the data folder: [`--data-dir`](../reference/options/#--data-dir-data_dir), `./alephgrid-data` if you do
not name one.

| Path | What |
|---|---|
| `<workbook id>/` | One workbook: `workbook.json` and its data in `data.duckdb` |
| `.trash/` | Workbooks in the trash |
| `.control/control.duckdb` | People, spaces, roles, sign-ins, tokens and the audit log |
| `.control/keys/` | The master key and the keys the server signs with |
| `.backups/` | Online backups |
| `.uploads/`, `.exports/`, `.tmp/` | Temporary files |
| `.agent-results/` | Results kept for AI agents for 24 hours |

Do not copy this folder with `cp` while the server runs. The copy can miss the latest changes. Use a backup.

Only one server can use a folder. A second one stops with "another Alephgrid server is using DATA; stop it first (one server
per data directory)". Do not share the folder between two computers over a network disk: the lock is not reliable there.

## Backups and restore

A backup holds every workbook with its history, and the people, spaces and roles. It does not hold the trash, unfinished
uploads, or the keys, unless you [add them](#keep-the-master-key).

### Back up while the server runs

As the instance admin, open **Administration → Backups** and press **Back up now**. When it is done, it says "Backup made."
**Verify** beside a backup reads it again and compares every checksum.

To do it on a schedule, and on another disk:

```bash
alephgrid --auth accounts --data-dir DATA \
  --backup-every 6h --backup-dir /other/disk/backups --backup-keep 5
```

The server keeps the newest 5 and removes older ones after each new backup. The log says so:

```
scheduled backup backup-1798413804298-… made: 14 workbooks, 1 older removed
```

:::caution
An online backup opens every workbook for a moment, so it needs room for one more open workbook. If people keep the server
full, it waits for 60 seconds and then **fails**. In our test, 3 busy workbooks with a memory budget of 1 GB were enough for
that. Give the server [room for more workbooks](#memory-and-compute) than people use at once, and check that the last
backup worked.
:::

It also takes time when memory is short. With a budget of 1 GB, 13 small workbooks (12 MB) took 31 and 41 seconds.

### Back up a stopped server

Stop the server first. The target must be a new or empty folder.

```bash
alephgrid --data-dir DATA --backup-to /other/disk/backup-1
```

```
backed up 13 workbooks to /other/disk/backup-1
```

### Keep the master key

The master key keeps sign-ins, service tokens, invitations and agent connections valid. A backup leaves it out, so that a
stolen backup cannot be used for that. Do one of these:

- Copy the file `DATA/.control/keys/master.key` once, to a safe place such as a password manager.
- Put the keys into the backup of a stopped server, locked with a passphrase of 12 characters or more. Keep the passphrase
  somewhere else:

```bash
export ALEPHGRID_BACKUP_PASSPHRASE='…'
alephgrid --data-dir DATA --backup-to /other/disk/backup-1 --include-keys
```

### Check a backup

```bash
alephgrid backup verify /other/disk/backup-1
```

```
ok       /other/disk/backup-1: 13 workbooks, 14,577,664 bytes, content id efee534d5aa95c21
```

With `--deep` it also opens every workbook. We changed one byte in a copy. The command said "DAMAGED", named the workbook and
ended with exit code 1, so a script can notice it. A restore of that copy was refused, and nothing was written.

A backup on the same disk is lost with the disk. Copy it to another computer. The server can also send each online backup to
an S3-compatible store: see [`--backup-s3-endpoint`](../reference/options/#--backup-s3-endpoint-url). We did not test that for
this page.

### Restore

Try this once before you need it.

1. Restore into a new or empty folder:

   ```bash
   alephgrid --data-dir NEW --restore-from /other/disk/backup-1
   ```

   ```
   restored 13 workbooks into NEW
   ```

   If the backup holds the keys, set `ALEPHGRID_BACKUP_PASSPHRASE` first. It then also says "restored the master and receipt
   keys from the backup".
2. If it does not hold the keys, copy your `master.key` to `NEW/.control/keys/master.key`.
3. Stop the old server, and start the new one with `--data-dir NEW` and your usual options.

In our test all workbooks, their history, the people and their roles were there. With the key, a browser that was signed in
stayed signed in. Without it, people sign in again with the same password, and tokens, invitations and agent connections have
to be made again.

The workbooks in a backup can be from slightly different moments. Each one is complete in itself.

## Upgrades and rollback

1. Read the [changelog](https://github.com/alephgrid/alephgrid/blob/main/CHANGELOG.md).
2. Make a backup and copy it to another computer.
3. Stop the server with Ctrl+C or `kill <pid>`. It finishes what is running and says "stopped cleanly".
4. Install the new version and start it with the same options.

People can leave their windows open. They see "Alephgrid was stopped. This window reconnects when it runs again; what you see
stays." What they type meanwhile is sent after the start: "Connected again. Your changes are saved."

If a new version stores workbooks in another way, it changes each one when it first opens, and keeps the old file beside it as
`data.duckdb.v<N>.bak`. Delete these files when you are content with the new version.

**Going back.** An older version does not open files of a newer format. Restore the backup from step 2 with the older version,
into an empty folder. Work done since then is not in it. Before 1.0 the format can change with a release, so do not skip the
backup. See the [versioning policy](../reference/versioning/).

### From 0.6.0 to 0.7.0

These notes come from the [changelog](https://github.com/alephgrid/alephgrid/blob/main/CHANGELOG.md).

- **Back up first.** The storage format is the same, so no copy is made when a workbook first opens. To go back to 0.6.0,
  restore that backup.
- **Do not go on using a workbook in 0.6.0 after 0.7.0 has opened it.** Totals that 0.6.0 then saves wrong can stay wrong,
  with no mark.
- **The first open works out every formula over a Table again,** because 0.6.0 could save a wrong total. The cells are marked
  as waiting until then. Formulas on hidden sheets are left out.
- **Show hidden sheets that have formulas over Tables.** While such a sheet is hidden, its totals are old, and so is every
  cell that reads them. Nothing marks them. Once shown, the sheet stays visible to everyone who can open the workbook until
  the next version.
- **Some of these sheets cannot be shown.** The message says that an earlier version may have damaged the formulas. Leave the
  sheet as it is, and do not use numbers that come from it. If you need them now, enter the formulas again on a visible sheet.
- **Some sheets can no longer be hidden, for now:** a sheet with a formula or a pivot table over a Table, or a data table that
  depends on one, and a sheet whose cells such a formula or a column of a Table reads.
- **Do not type a formula that reads a hidden sheet, or a Table on one.** It can show a wrong number.
- If you hid a sheet in 0.6.0 or earlier, moved cells and then showed it again, check its formulas over Tables by hand.
- **Make a new backup after the upgrade.** One made during a change could be incomplete in 0.6.0 and earlier. This finds such
  a copy in an old backup: `alephgrid backup verify DIR --deep`.
- On Linux, run the new install script again. It closes the settings file, which every user of the server could read. If other
  people use that server, change the secrets that were in it.

### From 0.5 to 0.6.0

- The storage format is the same as in 0.5.1. A workbook that uses something new may still not open in 0.5.1 again.
- Do not go back to 0.5.1 with the same data folder if you limit what people's agents may change. 0.6.0 rewrites these limits
  at the first start, and an older server does not see them.
- Service tokens stop when the person who made them is disabled. Let someone who stays make the ones you need.
- Changing roles needs a recent sign-in. If your single sign-on does not send `auth_time`, people cannot do it.
  [`--step-up-minutes 0`](../reference/options/#--step-up-minutes-step_up_minutes) turns the check off.
- Only an owner of a space can move a workbook out of it. Editors could before.
- The command palette is on Ctrl+Shift+K (⌘⇧K). Ctrl+K inserts a link.

### From 0.1.0 to 0.5.0

- Workbooks move to a new format when 0.5.0 first opens them. 0.1.0 cannot open them again. Each Table of an older workbook
  gets a sheet of its own.
- Service tokens only read, also those made as `editor`.
  [`--legacy-writing-tokens`](../reference/options/#--legacy-writing-tokens) lets those write for a while longer.
- Agent keys (`agc_…`) work only from the server's own computer. Other agents sign in through the server.
- With `--auth local`, only the browser window that the server opened can change data.

## What survives what

A change is saved when the page says **Saved**. It is then on disk, together with its line in the history.

| What happens | What is left | How we know |
|---|---|---|
| The program is killed | Every saved change | Killed 6 times with `kill -9` during steady writing. The last saved value was there each time, and the server was ready again in about 0.14 seconds. |
| A normal stop | Every saved change. Running work gets [`--shutdown-grace`](../reference/options/#--shutdown-grace-shutdown_grace) seconds, then it is taken back. | Stopped and started again with a workbook open |
| The disk is full | The change that does not fit is taken back. Everything else can be read, and small edits still work. | Filled a disk of 300 MB |
| The computer loses power | Saved changes should be there if the disk keeps its promises | Not tested |
| The disk breaks | Only your backups | |

A change that was not confirmed is either there completely or not at all.

### When the disk is full

A big change ends with "No space left on device". The server gives back a reserve of 32 MB, so that it can go on and also
start again. **Administration → Overview** says "released: the disk filled up. Free space; the 32 MB reserve comes back by
itself". Then:

1. Delete workbooks that nobody needs. Then empty the trash of the space: only that frees the disk. In our test it gave 248 MB
   back.
2. Move old backups to another disk.
3. Give the server a bigger disk.

No new backup is made meanwhile: "Not enough free disk for a backup: it needs about 259 MiB, 38 MiB are free".

## Memory and compute

A workbook takes memory only while it is open. All people in it share that memory. Four options decide how many fit:

| Option | What it does |
|---|---|
| [`--memory-budget`](../reference/options/#--memory-budget-memory_budget) | Memory shared by all open workbooks. Without it: 80% of the computer's memory. |
| [`--min-workbook-memory`](../reference/options/#--min-workbook-memory-min_workbook_memory) | The least that one open workbook gets. Without it: 256 MiB. |
| [`--idle-timeout`](../reference/options/#--idle-timeout-idle_timeout) | Closes a workbook that nobody uses. Without it: after 600 seconds. |
| [`--temp-budget`](../reference/options/#--temp-budget-temp_budget) | Disk for work that does not fit in memory. Without it: 64 GiB. |

The budget divided by the least share is the number of workbooks that can be open at once: 12 on a computer with 4 GiB, 25
with 8 GiB, 3 with a budget of 1 GB. Any number can be stored.

The budget is for the data engine. The whole program uses more. To cap it, set a limit in the system, such as `MemoryMax` in
systemd or a limit of the container.

**Administration → Workbooks and memory** shows what is open now.

### A workbook goes to sleep

After 10 minutes without use a workbook closes and gives its memory back. A window that only stands open does not count as
use. Running work does. The page says "This workbook is paused". Press any key or **Open again**. In our test a small
workbook was back in half a second.

### When the server is full

Someone opens one workbook too many. The server closes one that nobody has open. If there is none, it closes one that was not
used for 30 seconds ([`--make-room-after`](../reference/options/#--make-room-after-make_room_after)). If all are in use, the
new one waits: "Waiting for room on the server". After 60 seconds
([`--start-queue-timeout`](../reference/options/#--start-queue-timeout-start_queue_timeout)) it gives up with "The server is at
capacity", and **Try again**.

### More memory for one workbook

By default all open workbooks get the same share. For a big one, define a fixed size with
[`--profile`](../reference/options/#--profile-profiles):

```bash
alephgrid --auth accounts --profile large=4GiB:4 --profile own=8GiB:8:dedicated
```

This makes a size "large" with 4 GiB and 4 threads, and a size "own" that is never closed to make room. An organization admin
allows a size for a space. An owner of the space then chooses it in the workbook under **Tools → Compute and size…**. A
dedicated size needs an organization admin. The workbook restarts with the same data. We did not try this change for this page.

## Is the server well?

```bash
alephgrid health
```

It asks the server on this computer, prints the answer and ends with exit code 0 when all is well. Use `--url` for another
address. For a monitor there are:

| Address | What it says |
|---|---|
| `/readyz` | `ok` or `degraded`, with the state of the disk reserve and the last backup |
| `/metrics` | Numbers for Prometheus. Set [`--metrics-token`](../reference/options/#--metrics-token-metrics_token) to read them without signing in. |

Watch `backups` in `/readyz` if you use `--backup-every`. It says `failed` when the last backup did not work, `stale` when
there was none for too long, and `off` without a schedule.

`alephgrid diagnose --data-dir DATA --out diag.json` writes a file about the state of the server, also while it runs. Read it
before you send it to someone.

## Set a new password for someone

There is no mail for a lost password. Stop the server, then run this and start it again:

```bash
ALEPHGRID_NEW_PASSWORD='…' alephgrid --data-dir DATA --reset-password ana@example.com
```

It says "set a new password for `ana@example.com` and ended their sessions". The password needs 10 characters or more. A
password in a command can stay in the history of your shell. Without the variable, the command reads it from standard input.

## When something goes wrong

| You see | Why, and what to do |
|---|---|
| "the server is at capacity: 4 open workbooks would get 238 MiB each, below the minimum of 256 MiB; close a workbook or raise `--memory-budget` (waited 60 s in line)" | Too many workbooks are in use. As the reason of a failed backup, it means that the backup found no room. Raise `--memory-budget`, or back up when fewer people work. |
| "a Alephgrid server is using DATA; use its online backup (POST /api/admin/backups) or stop it first" | `--backup-to` needs a stopped server. Use **Back up now** instead. |
| "backup-1 is not empty; back up into a new directory" | Name a new folder. |
| "DATA is not empty; restore only into an empty data directory" | A restore never writes over data. Name a new folder. |
| "The last backup finished moments ago; try again in 56 s." | One backup a minute is allowed. |
| "backups hold no master key" after a restore | Copy your `master.key`, as in [Restore](#restore). You also see this when the backup does hold the keys and you did not set the passphrase. |
| "Address already in use" | Another program uses the port. Stop it, or choose another with `--port`. |
| "serving 0.0.0.0 without sign-in would let anyone who can reach it read and change every workbook; use `--auth accounts`" | Add `--auth accounts`. |
| "No space left on device" | See [When the disk is full](#when-the-disk-is-full). |

## Limits and known issues

- An online backup fails when the workbooks in use take the whole memory budget.
- **Administration → Backups** can say "made" for a backup that still runs. It is done when it is in the list below.
- One workbook runs in one process on one computer. Several servers can share accounts
  ([`--cluster-node`](../reference/options/#--cluster-node-url)), but not the work of one workbook. We did not test this for
  this page.
- Workbooks have limits for memory and threads, but they share one process. Do not put people who must not affect each other on
  one server.
- An export of 1 billion rows needed more than half of the 64 GiB for temporary files. The message says so. Raise
  `--temp-budget`, or export fewer rows.
- `TODAY()` and `NOW()` use one time zone for the whole server: UTC with accounts, and the zone of your computer without. Set
  another with [`--time-zone`](../reference/options/#--time-zone-time_zone), such as `Asia/Kolkata`.

## Next

- [Self-hosting](../self-hosting/): Docker, HTTPS and the address people use.
- [Collaboration and teams](../teams/): accounts, roles and limits for a space.
- [Every option](../reference/options/) of the program.
- The project's [operations guide](https://github.com/alephgrid/alephgrid/blob/main/docs/OPERATIONS.md) and
  [notes on durability](https://github.com/alephgrid/alephgrid/blob/main/docs/DURABILITY.md) go deeper.
