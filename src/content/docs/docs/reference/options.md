---
title: Every server option
description: All 110 options of the alephgrid server in 0.7.0, in the words of its own help text, each with its environment variable and default.
tableOfContents:
  maxHeadingLevel: 2
---

This page lists all 110 options of `alephgrid` 0.7.0. It is made from what `alephgrid --help` prints, so the words
are the program's own. [CLI and configuration](../cli/) explains the options most people need, in groups, and the other
commands of the program.

An option is set as a flag, `--port 8080`, or as its variable in the environment, `ALEPHGRID_PORT=8080`. When both are
given, the flag wins. Put passwords and secrets in the environment, not in flags.

Your version prints its own list with `alephgrid --help`.

## Options

### `--data-dir <DATA_DIR>`

Where workbooks are stored

Variable: `ALEPHGRID_DATA_DIR` · Default: `./alephgrid-data`

### `--host <HOST>`

Interface to bind. Use 0.0.0.0 to serve your team (with --auth accounts)

Variable: `ALEPHGRID_HOST` · Default: `127.0.0.1`

### `--port <PORT>`

Variable: `ALEPHGRID_PORT` · Default: `7878`

### `--auth <AUTH>`

`local`: no sign-in, for your own machine (loopback only). `accounts`: users sign in with a password or single sign-on and roles apply. On first start with accounts and no users, a one-time setup code is printed (or set ALEPHGRID_BOOTSTRAP_EMAIL and ALEPHGRID_BOOTSTRAP_PASSWORD to create the admin)

- `local`: No sign-in: one local user with every right. Only for a server bound to loopback
- `accounts`: Users sign in (password or OIDC); roles apply

Variable: `ALEPHGRID_AUTH` · Default: `local`

### `--public-url <PUBLIC_URL>`

Address people use to reach this server, e.g. https://grid.example.com. Required for single sign-on; with https, session cookies are marked Secure. Requests for other host names are refused

Variable: `ALEPHGRID_PUBLIC_URL`

### `--session-hours <SESSION_HOURS>`

Hours a sign-in lasts

Variable: `ALEPHGRID_SESSION_HOURS` · Default: `12`

### `--session-idle-minutes <SESSION_IDLE_MINUTES>`

Minutes a sign-in may go unused before it ends

Variable: `ALEPHGRID_SESSION_IDLE_MINUTES` · Default: `120`

### `--step-up-minutes <STEP_UP_MINUTES>`

Deciding on agent proposals needs a sign-in (or re-authentication) at most this many minutes old; 0 turns the check off

Variable: `ALEPHGRID_STEP_UP_MINUTES` · Default: `60`

### `--oidc-issuer <OIDC_ISSUER>`

OpenID Connect issuer URL for single sign-on (https)

Variable: `ALEPHGRID_OIDC_ISSUER`

### `--oidc-client-id <OIDC_CLIENT_ID>`

Variable: `ALEPHGRID_OIDC_CLIENT_ID`

### `--oidc-client-secret <OIDC_CLIENT_SECRET>`

Client secret (prefer the environment variable; omit for a public client)

Variable: `ALEPHGRID_OIDC_CLIENT_SECRET`

### `--oidc-scopes <OIDC_SCOPES>`

Variable: `ALEPHGRID_OIDC_SCOPES` · Default: `"openid email profile"`

### `--oidc-groups-claim <OIDC_GROUPS_CLAIM>`

ID-token claim with the user's groups, for granting space roles to groups

Variable: `ALEPHGRID_OIDC_GROUPS_CLAIM` · Default: `groups`

### `--oidc-label <OIDC_LABEL>`

Text of the single sign-on button

Variable: `ALEPHGRID_OIDC_LABEL` · Default: `"Sign in with SSO"`

### `--oidc-join <OIDC_JOIN>`

Who may join through single sign-on: `invite` (people with an invitation) or `any` (anyone the identity provider signs in joins the default organization, with no space roles until granted)

- `invite`: Only people with an open invitation for their verified email, or existing users
- `any`: Anyone the identity provider signs in becomes a member of the default organization (with no space roles until a membership or group mapping grants them)

Variable: `ALEPHGRID_OIDC_JOIN` · Default: `invite`

### `--space-storage <SPACE_STORAGE>`

Default storage limit of each space (its workbooks and trash), e.g. "500GB". Organization admins can set other limits per space

Variable: `ALEPHGRID_SPACE_STORAGE`

### `--space-workbooks <SPACE_WORKBOOKS>`

Default most workbooks per space

Variable: `ALEPHGRID_SPACE_WORKBOOKS`

### `--space-jobs <SPACE_JOBS>`

Default most bulk jobs (queries, imports, exports, copies) running at once per space

Variable: `ALEPHGRID_SPACE_JOBS`

### `--space-open-workbooks <SPACE_OPEN_WORKBOOKS>`

Default most workbooks open at once per space (compute)

Variable: `ALEPHGRID_SPACE_OPEN_WORKBOOKS`

### `--space-compute-memory <SPACE_COMPUTE_MEMORY>`

Default compute budget per space: memory its open workbooks are guaranteed, summed (standard counts --min-workbook-memory, other profiles their memory), e.g. "8GiB"

Variable: `ALEPHGRID_SPACE_COMPUTE_MEMORY`

### `--unsafe-no-auth`

Serve a network interface without sign-in. Anyone who can reach the port can read, change and delete every workbook

Variable: `ALEPHGRID_UNSAFE_NO_AUTH`

### `--unsafe-trust-loopback`

With --auth local, let every program on this machine change data, as before 0.5.0. Without it, changes need the local session that only the browser the server opened (or `alephgrid open`) gets; other loopback clients only read

Variable: `ALEPHGRID_UNSAFE_TRUST_LOOPBACK`

### `--no-browser`

Do not open a browser at start (with --auth local, run `alephgrid open` later)

Variable: `ALEPHGRID_NO_BROWSER`

### `--demo-rows <DEMO_ROWS>`

Create a demo workbook with this many synthetic flight rows

Flag only

### `--memory-budget <MEMORY_BUDGET>`

Memory shared by all open workbooks' DuckDB instances, e.g. "8GB". Defaults to 80% of RAM (or of the container's memory limit). Bounds DuckDB's buffer managers, not the process's total memory

Variable: `ALEPHGRID_MEMORY_BUDGET`

### `--threads <THREADS>`

DuckDB worker threads shared by all open workbooks. Defaults to all cores

Variable: `ALEPHGRID_THREADS`

### `--time-zone <TIME_ZONE>`

The time zone of TODAY() and NOW(), such as Asia/Kolkata. Defaults to the computer's own zone when the server serves only the person at it (--auth local), and to UTC otherwise

Variable: `ALEPHGRID_TIME_ZONE`

### `--temp-budget <TEMP_BUDGET>`

Temporary disk for DuckDB spill files and staged uploads (half each), e.g. "100GB"

Variable: `ALEPHGRID_TEMP_BUDGET` · Default: `64GiB`

### `--disk-reserve <DISK_RESERVE>`

Disk kept back so the server can still record state and restart when the disk fills; given back the moment a write runs out of space, and recreated once there is room. "0" turns it off

Variable: `ALEPHGRID_DISK_RESERVE` · Default: `32MiB`

### `--min-workbook-memory <MIN_WORKBOOK_MEMORY>`

Smallest memory share one open workbook may get; below it, idle workbooks are closed or new ones refused

Variable: `ALEPHGRID_MIN_WORKBOOK_MEMORY` · Default: `256MiB`

### `--idle-timeout <IDLE_TIMEOUT>`

Seconds without meaningful activity (requests, running work) before a workbook's compute is closed; open connections do not count. Its data stays

Variable: `ALEPHGRID_IDLE_TIMEOUT` · Default: `600`

### `--profile <PROFILES>`

A compute profile besides "standard", as ID=MEMORY:THREADS[:dedicated], e.g. "large=4GiB:4". Repeatable. Organization admins grant profiles to spaces

Flag only

### `--python-runtime <PYTHON_RUNTIME>`

A Python runtime directory made with `alephgrid python-runtime create`. Without one, Python functions cannot run (their cached results still show)

Variable: `ALEPHGRID_PYTHON_RUNTIME`

### `--python-isolation <PYTHON_ISOLATION>`

How Python workers are isolated: "auto" (the host's sandbox: sandbox-exec on macOS, bwrap on Linux; Python is refused without one) or "none" (no sandbox; only with --auth local, for one trusted person)

Variable: `ALEPHGRID_PYTHON_ISOLATION` · Default: `auto`

### `--python-timeout <PYTHON_TIMEOUT>`

Seconds one Python worker may run (wall and CPU time)

Variable: `ALEPHGRID_PYTHON_TIMEOUT` · Default: `30`

### `--python-memory <PYTHON_MEMORY>`

Memory one Python worker may use, e.g. "512MiB"

Variable: `ALEPHGRID_PYTHON_MEMORY` · Default: `512MiB`

### `--python-output <PYTHON_OUTPUT>`

Bytes of results one Python worker may write

Variable: `ALEPHGRID_PYTHON_OUTPUT` · Default: `16MiB`

### `--python-workers <PYTHON_WORKERS>`

Python workers running at once on the server

Variable: `ALEPHGRID_PYTHON_WORKERS` · Default: `2`

### `--start-queue-timeout <START_QUEUE_TIMEOUT>`

Seconds a workbook start waits in line when the server is at capacity

Variable: `ALEPHGRID_START_QUEUE_TIMEOUT` · Default: `60`

### `--make-room-after <MAKE_ROOM_AFTER>`

When the server is full, close a workbook that is open but was not used for this many seconds to make room for another. Its pages say that it is paused

Variable: `ALEPHGRID_MAKE_ROOM_AFTER` · Default: `30`

### `--view-ttl <VIEW_TTL>`

Seconds before an unused sorted or filtered view's materialization is dropped

Variable: `ALEPHGRID_VIEW_TTL` · Default: `900`

### `--max-workbook-size <MAX_WORKBOOK_SIZE>`

Largest a workbook's database may grow (e.g. 50GiB); operations that add data are refused past it, deleting stays possible. Default: no limit

Variable: `ALEPHGRID_MAX_WORKBOOK_SIZE`

### `--max-upload <MAX_UPLOAD>`

Largest file upload, e.g. "100GB"

Variable: `ALEPHGRID_MAX_UPLOAD` · Default: `100GiB`

### `--max-message <MAX_MESSAGE>`

Largest WebSocket message a client may send (edits, pastes)

Variable: `ALEPHGRID_MAX_MESSAGE` · Default: `16MiB`

### `--request-timeout <REQUEST_TIMEOUT>`

Seconds an interactive request (fetch, edit) may take, waiting included

Variable: `ALEPHGRID_REQUEST_TIMEOUT` · Default: `30`

### `--job-timeout <JOB_TIMEOUT>`

Seconds a bulk job (import, query, sort, copy, export) may take

Variable: `ALEPHGRID_JOB_TIMEOUT` · Default: `3600`

### `--shutdown-grace <SHUTDOWN_GRACE>`

Seconds running work may take to finish on shutdown before it is interrupted

Variable: `ALEPHGRID_SHUTDOWN_GRACE` · Default: `30`

### `--disable-sql`

Refuse every operation that runs user-written SQL: the SQL console, saved queries, tables from queries, SQL formula columns and SQL functions. Spreadsheet formulas, no-code analysis and Python functions stay available

Variable: `ALEPHGRID_DISABLE_SQL`

### `--no-assistant`

Turn the built-in assistant off. It runs on the key a person enters for a model provider and sends nothing without one; with this flag no key can be entered and no request is ever made to a provider. Agents that connect over MCP are not affected

Variable: `ALEPHGRID_NO_ASSISTANT`

### `--features <FEATURES>`

Groups of screens to show beyond the spreadsheet, comma separated: review, governance, warehouses, teams, or all. This only shows or hides; what each person may do is checked on every request either way

Variable: `ALEPHGRID_FEATURES`

### `--legacy-writing-tokens`

Let service tokens made as `editor` before this release keep changing data, for one release. Without it every service token only reads, because only people change data and decide on what agents propose. Each change such a token makes is recorded in the audit log as unreviewed automation

Variable: `ALEPHGRID_LEGACY_WRITING_TOKENS`

### `--allow-static-agent-tokens-remote`

Accept static agent connection tokens (`agc_…`) at /mcp from other machines. Without it they work only from this machine (a loopback peer with no forwarding header); remote MCP clients sign in through this server's OAuth flow instead

Variable: `ALEPHGRID_ALLOW_STATIC_AGENT_TOKENS_REMOTE`

### `--cluster-node <URL>`

Cluster mode: this node's address as its peers reach it (https://node-a:7878)

Variable: `ALEPHGRID_CLUSTER_NODE`

### `--cluster-peers <URLS>`

Cluster mode: the other nodes' addresses, comma separated

Variable: `ALEPHGRID_CLUSTER_PEERS`

### `--cluster-trust <FILE>`

Cluster mode: a file with the peers' ticket keys (their /.well-known/alephgrid/keys.json documents merged into {"keys": [...]})

Variable: `ALEPHGRID_CLUSTER_TRUST`

### `--allow-private-lake-endpoints`

Let lake connections name hosts on private networks or this machine (an internal MinIO or catalog). Off by default: a space manager could otherwise point the reader at internal services or the cloud metadata address

Variable: `ALEPHGRID_ALLOW_PRIVATE_LAKE_ENDPOINTS`

### `--allow-lake-server-identity`

Let administrators of a server with accounts add lake connections that use what the server itself can reach: its own AWS identity (credential_chain, S3 Tables, Glue) and Lance datasets on its disk. Off by default: everything its role can read would be open to the space the connection is in

Variable: `ALEPHGRID_ALLOW_LAKE_SERVER_IDENTITY`

### `--adbc-driver <NAME=PROTOCOL:PATH>`

An ADBC driver this server may load, as NAME=PROTOCOL:PATH: a name people see, how the driver is addressed (postgresql or flight_sql) and the absolute path of its library. Repeat the flag, or separate entries with commas. A driver is native code that runs as this server's user, so name only libraries you trust. None by default

Variable: `ALEPHGRID_ADBC_DRIVERS`

### `--google-oauth-client-id <GOOGLE_OAUTH_CLIENT_ID>`

The server's Google OAuth client, for connecting Google accounts to Google Sheets connections (a web client whose redirect URI is &lt;public URL&gt;/api/lake/oauth/callback)

Variable: `ALEPHGRID_GOOGLE_OAUTH_CLIENT_ID`

### `--google-oauth-client-secret <GOOGLE_OAUTH_CLIENT_SECRET>`

Variable: `ALEPHGRID_GOOGLE_OAUTH_CLIENT_SECRET`

### `--microsoft-oauth-client-id <MICROSOFT_OAUTH_CLIENT_ID>`

The server's Microsoft (Entra) app, for connecting Microsoft accounts to Excel online connections (redirect URI &lt;public URL&gt;/api/lake/oauth/callback)

Variable: `ALEPHGRID_MICROSOFT_OAUTH_CLIENT_ID`

### `--microsoft-oauth-client-secret <MICROSOFT_OAUTH_CLIENT_SECRET>`

Variable: `ALEPHGRID_MICROSOFT_OAUTH_CLIENT_SECRET`

### `--microsoft-oauth-tenant <MICROSOFT_OAUTH_TENANT>`

The tenant people sign in to: `organizations` (the default), a tenant id or a domain

Variable: `ALEPHGRID_MICROSOFT_OAUTH_TENANT` · Default: `organizations`

### `--allow-private-integration-endpoints`

Let space owners point integrations (approval channels, receipt feeds, identity providers' keys) at hosts on private networks or this machine, and allow plain http. Off by default, for the same reason as lake endpoints

Variable: `ALEPHGRID_ALLOW_PRIVATE_INTEGRATION_ENDPOINTS`

### `--hook-client-cert-header <NAME>`

The header a TLS-terminating proxy puts a verified client certificate in (RFC 9440 Client-Cert), for gateway hooks that authenticate with mutual TLS. Set it only when every request reaches the server through that proxy and the proxy replaces the header

Variable: `ALEPHGRID_HOOK_CLIENT_CERT_HEADER`

### `--otlp-endpoint <URL>`

Send OpenTelemetry spans of agent reads, proposals and decisions to this OTLP/HTTP collector (https://collector:4318; spans go to &lt;URL&gt;/v1/traces as JSON). Off by default

Variable: `ALEPHGRID_OTLP_ENDPOINT`

### `--otlp-header <NAME=VALUE>`

A header for the collector, NAME=VALUE (repeatable), such as an API key

Variable: `ALEPHGRID_OTLP_HEADERS`

### `--otlp-service-name <OTLP_SERVICE_NAME>`

The service.name of the spans

Variable: `ALEPHGRID_OTLP_SERVICE_NAME` · Default: `alephgrid`

### `--smtp-host <HOST>`

A mail relay for approval notices (spaces choose whether to email the people who decide; push approval emails the person asked). TLS is required off this machine

Variable: `ALEPHGRID_SMTP_HOST`

### `--smtp-port <SMTP_PORT>`

Variable: `ALEPHGRID_SMTP_PORT` · Default: `587`

### `--smtp-tls <SMTP_TLS>`

starttls (port 587), tls (port 465), or none (a relay on this machine only)

Variable: `ALEPHGRID_SMTP_TLS` · Default: `starttls`

### `--smtp-user <SMTP_USER>`

Variable: `ALEPHGRID_SMTP_USER`

### `--smtp-password <SMTP_PASSWORD>`

The relay password (prefer the environment variable to the flag)

Variable: `ALEPHGRID_SMTP_PASSWORD`

### `--smtp-from <ADDRESS>`

The sender address of notices

Variable: `ALEPHGRID_SMTP_FROM`

### `--control-db <URL>`

A PostgreSQL database every node of a cluster shares for users, sessions, spaces, grants, receipts and workbook placement (postgres://user:pass@host/db, or a libpq string). Needs the postgres extension (`alephgrid extensions install`) and the same master key on every node. Default: .control/control.duckdb on this node

Variable: `ALEPHGRID_CONTROL_DB`

### `--notify-webhook <URL>`

Post an event (ids, counts and the review link; never rows) here when an agent proposes a change or a person decides on one. Each carries a signed ticket

Variable: `ALEPHGRID_NOTIFY_WEBHOOK`

### `--anchor-url <URL>`

Post the receipt chain's signed head here every --anchor-minutes, so history before it cannot be rewritten unnoticed

Variable: `ALEPHGRID_ANCHOR_URL`

### `--anchor-minutes <ANCHOR_MINUTES>`

Variable: `ALEPHGRID_ANCHOR_MINUTES` · Default: `10`

### `--log-origin <NAME>`

The receipt log's name in its checkpoints (C2SP origin), e.g. grid.example.com/receipts. Default: from --public-url at first start, then kept. Witnesses know the log by it

Variable: `ALEPHGRID_LOG_ORIGIN`

### `--checkpoint-seconds <CHECKPOINT_SECONDS>`

Make a checkpoint of the receipt log this often while receipts arrive (one is also made at every sign-off); 0: only at sign-off

Variable: `ALEPHGRID_CHECKPOINT_SECONDS` · Default: `60`

### `--seal-minutes <SEAL_MINUTES>`

Seal a checkpoint this often: it also gets ML-DSA-65 and SLH-DSA signatures and goes to the public anchors

Variable: `ALEPHGRID_SEAL_MINUTES` · Default: `60`

### `--witness <KEY URL>`

A witness that checks and cosigns checkpoints (C2SP tlog-witness), as "&lt;verifier key&gt; &lt;url&gt;"; repeat for more (`alephgrid witness init` prints the key)

Variable: `ALEPHGRID_WITNESSES`

### `--witness-quorum <N>`

Cosignatures a checkpoint needs before it is published at /log/checkpoint and counts as witnessed. Default: 1 when a witness is set, else 0

Variable: `ALEPHGRID_WITNESS_QUORUM`

### `--tsa-url <URL>`

Time-stamp each sealed checkpoint's hash at this RFC 3161 time-stamping authority (only the hash is sent). Off by default

Variable: `ALEPHGRID_TSA_URL`

### `--ots-calendar <URL>`

Submit each sealed checkpoint's hash to this OpenTimestamps calendar (it is anchored in Bitcoin within hours; only the hash is sent); repeat for more. Off by default

Variable: `ALEPHGRID_OTS_CALENDARS`

### `--verify-every <INTERVAL>`

Check the receipt chain, the log, every signature and the anchors this often, and alert through --notify-webhook when something is wrong ("1h", "6h"; "off" to stop)

Variable: `ALEPHGRID_VERIFY_EVERY` · Default: `1h`

### `--agent-read-rows-per-day <AGENT_READ_ROWS_PER_DAY>`

Rows an agent connection's reads may return per day (UTC), unless a space owner set the connection's own budget. 0: no limit. Past it, reads are refused until the day ends

Variable: `ALEPHGRID_AGENT_READ_ROWS_PER_DAY` · Default: `1000000`

### `--agent-read-bytes-per-day <AGENT_READ_BYTES_PER_DAY>`

Bytes an agent connection's reads may return per day (UTC), unless a space owner set the connection's own budget. 0: no limit

Variable: `ALEPHGRID_AGENT_READ_BYTES_PER_DAY` · Default: `1000000000`

### `--master-key-file <FILE>`

File holding the 32-byte master key that every stored secret (sessions, tokens, agent connections, invitations) is hashed under. Default: `.control/keys/master.key` in the data directory, made at first start. Back it up apart from the data. The key can instead be given as 64 hex characters in ALEPHGRID_MASTER_KEY

Variable: `ALEPHGRID_MASTER_KEY_FILE`

### `--master-key-keychain <SERVICE[/ACCOUNT]>`

Keep the master key in the OS keychain (macOS keychain, or the Secret Service through secret-tool on Linux; not on Windows yet) under SERVICE[/ACCOUNT]; made at first start

Variable: `ALEPHGRID_MASTER_KEY_KEYCHAIN`

### `--master-key-command <CMD>`

Run this command (sh -c; cmd /C on Windows) at start; its first line is the master key in 64 hex characters (Vault, 1Password, a hardware token)

Variable: `ALEPHGRID_MASTER_KEY_COMMAND`

### `--master-key-kms <KEY>`

Wrap the master key with this AWS KMS key (id, ARN or alias); only the wrapped key is kept, in .control/keys/master.key.kms. Credentials come from the environment

Variable: `ALEPHGRID_MASTER_KEY_KMS`

### `--master-key-kms-region <REGION>`

The region of --master-key-kms when the key is not an ARN (default AWS_REGION)

Variable: `ALEPHGRID_MASTER_KEY_KMS_REGION`

### `--sheet-copy-rows <SHEET_COPY_ROWS>`

Most rows copied from a table or query into a sheet

Variable: `ALEPHGRID_SHEET_COPY_ROWS` · Default: `100000`

### `--backup-to <DIR>`

Back up every workbook in --data-dir into this new directory, then exit. Refuses while a server uses the data directory (use POST /api/admin/backups then)

Flag only

### `--backup-dir <DIR>`

Where online backups go: scheduled ones (--backup-every) and those made from Administration. Default: `.backups` in the data directory. Put it on another disk

Variable: `ALEPHGRID_BACKUP_DIR`

### `--backup-every <INTERVAL>`

Make an online backup this often while the server runs, e.g. "6h", "30m", "1d" (at least a minute). Default: only when asked

Variable: `ALEPHGRID_BACKUP_EVERY`

### `--backup-keep <COUNT>`

Online backups kept; older ones are removed after each new one

Variable: `ALEPHGRID_BACKUP_KEEP` · Default: `5`

### `--backup-s3-endpoint <URL>`

Copy every online backup to this S3-compatible endpoint, e.g. https://s3.eu-west-1.amazonaws.com. Keys come from ALEPHGRID_BACKUP_S3_ACCESS_KEY_ID and ALEPHGRID_BACKUP_S3_SECRET_ACCESS_KEY

Variable: `ALEPHGRID_BACKUP_S3_ENDPOINT`

### `--backup-s3-bucket <BUCKET>`

The bucket backups are copied to (with --backup-s3-endpoint)

Variable: `ALEPHGRID_BACKUP_S3_BUCKET`

### `--backup-s3-prefix <PREFIX>`

A key prefix in the bucket (default: none)

Variable: `ALEPHGRID_BACKUP_S3_PREFIX` · Default: `""`

### `--backup-s3-region <REGION>`

The bucket's region (for signing; "auto" for stores that ignore it)

Variable: `ALEPHGRID_BACKUP_S3_REGION` · Default: `us-east-1`

### `--backup-s3-virtual-hosted`

Address objects as bucket.host/key instead of host/bucket/key

Variable: `ALEPHGRID_BACKUP_S3_VIRTUAL_HOSTED`

### `--restore-from <DIR>`

Restore the backup in this directory into --data-dir (which must be empty), then exit

Flag only

### `--include-keys`

With --backup-to: also store the master key and the receipt key in the backup, encrypted under a passphrase (ALEPHGRID_BACKUP_PASSPHRASE or --keys-passphrase-file). With --restore-from, a backup holding keys is restored with them when the passphrase is given

Flag only

### `--keys-passphrase-file <FILE>`

File whose first line is the passphrase for --include-keys

Flag only

### `--reset-password <EMAIL>`

Set a new password for the user with this email in --data-dir, end their sessions, then exit. For a lost instance admin password; the server must be stopped. The new password is read from ALEPHGRID_NEW_PASSWORD, else from the first line of standard input

Flag only

### `--web-dir <WEB_DIR>`

Serve the web UI from this directory instead of the embedded build

Variable: `ALEPHGRID_WEB_DIR`

### `--log-format <LOG_FORMAT>`

Log format: `text` for people, `json` for log collectors (one object per line, with the request id, workbook and job of each line where known). Set levels with RUST_LOG

Values: `text`, `json`.

Variable: `ALEPHGRID_LOG_FORMAT` · Default: `text`

### `--metrics-token <METRICS_TOKEN>`

A bearer token (at least 16 characters) a Prometheus scraper sends to read GET /metrics. Instance admins can always read it; without a token nobody else can

Variable: `ALEPHGRID_METRICS_TOKEN`
