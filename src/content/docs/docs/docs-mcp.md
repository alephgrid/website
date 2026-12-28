---
title: Read these docs from your agent
description: A public MCP server that lets an AI agent search and read the Alephgrid documentation. No account and no key.
---

An AI agent can search and read this website through the
[Model Context Protocol](https://modelcontextprotocol.io) (MCP). The address is:

```text
https://alephgrid.dev/mcp
```

It is public and free to use. There is no account and no key.

## Copy a ready prompt

Every documentation page has a **For agents** button beside its title. It copies a prompt with this address
and the page you are on. Paste it into your agent and add your question.

## What it can do

| Tool | What it does |
|---|---|
| `search_docs` | Finds pages by key words. Returns the path, the section that matches best, a short excerpt and the address. `limit` sets how many pages, up to 20 |
| `read_page` | Returns a page as Markdown, up to 15,000 characters at a time. `section` picks one part of the page, and `offset` reads on |
| `list_pages` | Lists every page with its title and description. `section` picks one group of the sidebar |

It covers the documentation, the blog and the other pages of this site, as they are now. They describe
the current release.

## What it cannot do

- It reads documentation only. It cannot see, open or change any workbook, yours or anyone else's.
- It changes nothing and keeps no session. The program does not log what an agent asks. The site is
  hosted on Cloudflare, which handles every request to it.
- It takes up to about 120 requests a minute from one address.

To let an agent work with your workbooks, connect it to your own Alephgrid. That is a different MCP
server, inside the program you run, and it needs a key or a sign-in. See
[Agents over MCP](../agents-mcp/). You can connect both.

## Connect a client

In any client that supports remote MCP servers, add a server with these settings:

- **Transport:** Streamable HTTP, which some clients call HTTP
- **Address:** `https://alephgrid.dev/mcp`
- **Sign-in:** none

For example, in [Claude Code](https://code.claude.com/docs/en/mcp):

```sh
claude mcp add --transport http alephgrid-docs https://alephgrid.dev/mcp
```

This adds it for the current project. Put `--scope user` after `--transport http` to have it in all your projects.
`claude mcp list` shows whether it connects.

To share it with everyone who works on a repository, put this in `.mcp.json` at its root:

```json
{
  "mcpServers": {
    "alephgrid-docs": {
      "type": "http",
      "url": "https://alephgrid.dev/mcp"
    }
  }
}
```

Then ask your agent something like "Search the Alephgrid docs for how undo works".

## Protocol details

- `POST /mcp` takes one JSON-RPC message and answers with JSON. There are no streams, so `GET` answers 405.
- Protocol versions: `2026-07-28`, and `2025-11-25`, `2025-06-18` and `2025-03-26` for clients that start
  with `initialize`.
- A request may have at most 64 KB.
- Web pages of any origin may call it.
- [`/.well-known/mcp/docs-server.json`](https://alephgrid.dev/.well-known/mcp/docs-server.json) describes the
  server in the format of the MCP Registry.

## Without MCP

Every page also has a Markdown version: `/docs/teams/` has `/docs/teams.md`.
[`llms.txt`](https://alephgrid.dev/llms.txt) lists them all, and
[`llms-full.txt`](https://alephgrid.dev/llms-full.txt) has the whole documentation in one file.
