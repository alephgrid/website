---
title: Self-hosting
description: Run Alephgrid for a team with accounts, roles, SSO, quotas, audit and backups.
---

The same single binary that runs on your laptop runs on a server. With `--auth accounts`,
people sign in with a password or single sign-on (OpenID Connect), and spaces grant them
owner, editor or viewer roles.

:::note[Container image]
`ghcr.io/alephgrid/alephgrid` (linux/amd64 and linux/arm64) starts with accounts sign-in:
`docker run -d --name alephgrid -p 7878:7878 -v alephgrid-data:/data ghcr.io/alephgrid/alephgrid:0.5.1`,
then `docker logs alephgrid | grep setup` for the one-time setup code. A Helm chart comes later.
:::

## The short version

```bash
./target/release/alephgrid --auth accounts \
  --public-url https://grid.example.com
```

- `--auth local` (the default) means no sign-in and loopback only — for your own machine.
- `--auth accounts` enables sign-in, spaces, roles, invitations, quotas, audit log and backups.
- `--public-url` is how people reach the server; an `https` URL makes cookies Secure. Put a
  TLS-terminating reverse proxy in front.
- Single sign-on: `--oidc-issuer` and `--oidc-client-id` (secret via
  `ALEPHGRID_OIDC_CLIENT_SECRET`).

## Operations

Running it for others — backups, upgrades, restores, storage ownership — is covered by the
repository's [operations guide](https://github.com/alephgrid/alephgrid/blob/main/docs/OPERATIONS.md).
Teams, roles and identity-provider groups:
[teams guide](https://github.com/alephgrid/alephgrid/blob/main/docs/TEAMS.md).

## Agents (MCP)

Agents connect over Streamable HTTP (`/mcp`) or stdio (`alephgrid mcp`), per space or workbook.
They read, query and edit. On a team server every change an agent makes waits for a person, until
an owner of the space allows small changes in that workbook. An agent on another computer signs in
through the server. See [agents over MCP](../agents-mcp/).
