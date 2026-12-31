---
title: Connect an AI assistant over MCP
description: Let Claude, Codex, or another MCP client search your Chek libraries, read and save reading progress, and export chapters.
---

Chek server serves the [Model Context Protocol](https://modelcontextprotocol.io) at `/mcp`. An assistant such as Claude or Codex can then use your server with your account. It can search your libraries and sources, read and save reading progress, manage extensions, and export a chapter as a PDF or CBZ file.

You need Chek server 0.6.0 or later. The client must reach the server over HTTPS. To set up HTTPS, read [Serve Chek over HTTPS](/self-hosting/reverse-proxy/).

## Add Chek to your client

In each example, replace `https://chek.example.org` with the address of your server.

- In Claude Code, run this command:

	```sh
	claude mcp add --transport http chek https://chek.example.org/mcp
	```

	Then run `/mcp` in Claude Code and select `chek` to sign in.

- In Codex, run these commands:

	```sh
	codex mcp add chek --url https://chek.example.org/mcp
	codex mcp login chek
	```

- In Claude on the web or the desktop app, add a custom connector with the address `https://chek.example.org/mcp`.

- In another MCP client, add a Streamable HTTP server with the same address. The client must support OAuth sign-in.

## Sign in

When the client connects for the first time, it opens a Chek page in your browser. The page names the client that asks for access.

1. Sign in with your Chek name and password. If the server has [sign-in providers](/self-hosting/sign-in-providers/), you can click a provider instead.
2. Click **Sign in and allow**.

The browser goes back to the client, and the client can use Chek. To refuse access, click **Don't allow**.

The client gets the same access that you have. It sees only the libraries that you can open, and an admin's client can do what an admin can do.

## End access

Each client gets its own session. It shows in your devices with the name of the client and `(MCP)`, such as `Claude (MCP)`.

- To end a client's access, sign out that device in **Settings** in the web app. With the API, send `DELETE /api/v1/me/sessions/{sessionId}`.
- A session ends after 90 days without use. The client then asks you to sign in again.
- A password change ends all your other sessions, including the sessions of your clients.

## Tools

The server offers five tools. The client doesn't load every operation of the API at the start, so the tools use about 1,000 tokens of context.

| Tool | What it does |
| --- | --- |
| `getOverview` | Returns the signed-in account, the libraries, what you are reading, and the installed extensions in one call. Needs Chek server NEXT_RELEASE or later |
| `findOperations` | Finds the API operations that match a few words, such as `reading progress` |
| `describeOperation` | Returns the description of an operation and the JSON Schema of its arguments |
| `callOperation` | Runs an operation on your server as you |
| `exportChapter` | Makes one PDF or CBZ file from every page of a chapter |

The operations are the operations in the [API reference](/api/reference/). The server reads them from its own `openapi.yaml`, so the tools always match the server's version.

`exportChapter` takes a `publicationId` for a book in a library. For a chapter from a source, it takes an `extensionId` and a `chapterId`. The PDF has JPEG pages. CBZ keeps the original images.

Files, large images, and exported chapters come back as a download link under `/mcp/downloads`. Each link works for one hour.

The server also offers four prompts, such as `reading-now`. A client that supports MCP prompts lists them. They need Chek server NEXT_RELEASE or later.

For the calls that an agent makes with these tools, read [Use Chek from an AI agent](/api/agents/).

## Set the public address

The server builds its sign-in and download addresses from the `Host` and `X-Forwarded-Proto` headers of each request. If your reverse proxy changes these headers, set `CHEK_PUBLIC_URL` to the address that people use, such as `https://chek.example.org`. For more about this variable, read [Configuration](/self-hosting/configuration/).

## Use the npm package

If your server is older than 0.6.0, or the client can't reach the server over HTTPS, use the [`@readchek/mcp`](https://www.npmjs.com/package/@readchek/mcp) package. It runs on your computer and talks to the server with your session. It saves exported chapters to your computer, in `~/Downloads` by default. It needs Node.js 20 or later.

1. Sign in to your Chek server:

	```sh
	npx -y @readchek/mcp login
	```

	Enter the address of your server, then your name and password. If the server has sign-in providers, you can choose a provider and sign in in your browser.

2. Add Chek to your clients:

	```sh
	npx -y @readchek/mcp install
	```

	This command adds Chek to Claude Code, Claude Desktop, and Codex when it finds them. To pick clients, name them, such as `npx -y @readchek/mcp install claude codex`.

To sign out, run `npx -y @readchek/mcp logout`. For the package's settings, read its [README](https://github.com/readchek/chek/tree/main/mcp#readme).

## Try it on the demo

The demo at `demo.chek.page` doesn't serve `/mcp`. To try MCP without a server of your own, use the npm package with the demo:

1. Run `npx -y @readchek/mcp login`.
2. Enter `https://demo.chek.page` as the address, `demo` as the name, and `demochekreader` as the password.
3. Run `npx -y @readchek/mcp install`.

The demo account has the limits in [Demo accounts](/self-hosting/users/#demo-accounts).
