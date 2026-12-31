---
title: Use Chek from an AI agent
description: Call a Chek server from an agent or a script over MCP. Find an operation, read its arguments, call it, export a chapter, and handle errors.
---

An agent can do everything that the Chek apps do: search libraries and sources, read and save reading progress, manage libraries and extensions, and export chapters. This page shows the calls an agent makes, with the answers from Chek server NEXT_RELEASE.

To connect Claude or Codex by hand, read [Connect an AI assistant over MCP](/api/mcp/) first. This page is for the agent itself, and for you when you write one.

## Choose how to connect

| Way | Use it when |
| --- | --- |
| `POST /mcp` on the server | The agent can reach the server over HTTPS. Needs Chek server 0.6.0 or later. This page describes NEXT_RELEASE |
| The [`@readchek/mcp`](https://www.npmjs.com/package/@readchek/mcp) package | The agent runs on your computer, the server is older, or exported files must land on your disk |
| The HTTP API | You write the client yourself. Read the [API overview](/api/overview/) |

All three use the same operations with the same names. An operation's id, such as `searchPublications`, is its `operationId` in the [API reference](/api/reference/).

## Send a request to `/mcp`

`/mcp` takes one JSON-RPC message for each `POST` and answers with JSON. The server keeps no MCP session, so a client needs no `initialize` call before a tool call.

An MCP client signs in with OAuth. A script can send a session token from `POST /api/v1/auth/sign-in` instead:

```sh
SERVER=https://chek.example.org
TOKEN=$(curl -s -X POST $SERVER/api/v1/auth/sign-in \
	-H 'content-type: application/json' \
	-d '{"name": "sam", "password": "<password>", "device": "My agent"}' | jq -r .token)

curl -s -X POST $SERVER/mcp \
	-H "Authorization: Bearer $TOKEN" \
	-H 'content-type: application/json' \
	-d '{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}'
```

The answer lists five tools: `getOverview`, `findOperations`, `describeOperation`, `callOperation`, and `exportChapter`. Every example below is the `params` of a `tools/call` request:

```json
{ "jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": { "name": "findOperations", "arguments": { "query": "reading progress" } } }
```

A request without a valid token answers `401` with a `WWW-Authenticate` header. The header names the address where an MCP client learns how to sign in.

## Start with an overview

To learn what the server holds, call `getOverview`. It takes no arguments:

```json
{ "name": "getOverview", "arguments": {} }
```

The answer's text is one JSON object:

```json
{
	"server": { "version": "NEXT_RELEASE" },
	"user": { "id": 1, "name": "sam", "role": "admin" },
	"libraries": [{ "libraryId": 1, "name": "Comics", "kind": "folder", "scan": "idle" }],
	"continueReading": [{ "publicationId": 3, "title": "Test Comic 1", "seriesId": 2, "series": "Test Comic", "format": "cbz", "read": 0.5 }],
	"recentlyAdded": [{ "publicationId": 3, "title": "Test Comic 1", "seriesId": 2, "series": "Test Comic", "format": "cbz" }],
	"installedExtensions": [],
	"next": ["searchPublications finds books and comics in the libraries by title."]
}
```

| Field | Contents |
| --- | --- |
| `continueReading` | Up to five publications that the person is reading. `read` is the position from 0 to 1 |
| `recentlyAdded` | The five newest publications |
| `next` | Operations to try next |

The ids in the answer are the ids that other operations take. If one part fails, that part holds an `error` and the other parts still come back.

## Find an operation

To find an operation, call `findOperations` with a few words:

```json
{ "name": "findOperations", "arguments": { "query": "reading progress" } }
```

The answer has one line for each match, best match first, and at most 15 lines:

```text
getProgress: GET /api/v1/publications/{publicationId}/progress (Progress). Get your reading position. Needs publicationId.
saveProgress: PUT /api/v1/publications/{publicationId}/progress (Progress). Save your reading position. Needs publicationId, body.
listContinueReading: GET /api/v1/me/continue-reading (Progress). List publications to continue.
```

`Needs` names the arguments that the operation can't run without.

To list every operation, leave `query` empty. To list one group, set `tag` to `Accounts`, `Libraries`, `Catalog`, `Reading`, `Progress`, `Annotations`, or `Extensions`.

## Read an operation's arguments

To read what an operation takes, call `describeOperation`:

```json
{ "name": "describeOperation", "arguments": { "operationId": "searchPublications" } }
```

The answer is the operation's description, then a JSON Schema of its arguments:

```json
{
	"type": "object",
	"properties": {
		"q": { "type": "string", "description": "What to search for, up to 200 characters.", "minLength": 1, "maxLength": 200 },
		"libraryId": { "type": "integer", "description": "Search only this library." },
		"cursor": { "type": "string", "description": "Opaque cursor from the previous page's `nextCursor`." },
		"limit": { "type": "integer", "description": "Items per page. Values outside the range are clamped.", "default": 50, "minimum": 1, "maximum": 200 }
	},
	"required": ["q"]
}
```

Path parameters and query parameters are arguments by their own names. A JSON request body is the one argument named `body`.

## Call an operation

To run an operation, call `callOperation` with the `operationId` and the `arguments`:

```json
{ "name": "callOperation", "arguments": { "operationId": "searchPublications", "arguments": { "q": "test comic" } } }
```

The answer's text is the JSON that the API returns:

```json
{
	"items": [
		{ "id": 3, "series": { "id": 2, "title": "Test Comic" }, "title": "Test Comic 1", "numberLabel": null, "format": "cbz", "pageCount": 3, "available": true, "hasCover": true }
	]
}
```

An operation with a body takes the body inside `body`. This call saves a reading position at the second of three pages:

```json
{
	"name": "callOperation",
	"arguments": {
		"operationId": "saveProgress",
		"arguments": {
			"publicationId": 3,
			"body": {
				"expectedRevision": 0,
				"locator": { "href": "2", "type": "image/png", "locations": { "position": 2, "totalProgression": 0.5 } }
			}
		}
	}
}
```

The answer holds the new `revision`. Send that number as `expectedRevision` in the next save. For the rules of positions, read [Read and sync from a client](/api/reading/).

Every operation except a `GET` changes data on the server. The agent has the same access as the account that signed in.

## Start with these operations

| Goal | Operation |
| --- | --- |
| Find a book or comic in the libraries | `searchPublications` |
| List what the person is reading | `listContinueReading` |
| List new arrivals | `listRecentlyAdded` |
| List the libraries | `listLibraries` |
| List a library's series, or a series' publications | `listLibrarySeries`, `listSeriesPublications` |
| Read or save a reading position | `getProgress`, `saveProgress` |
| List bookmarks and highlights | `listAnnotations` |
| List the installed extensions | `listInstalledExtensions` |
| Search a source | `searchSource` |
| List a source series' chapters | `listRemoteChapters` |

A list answers with `items` and, when more remain, a `nextCursor`. To read the next page, send the `nextCursor` as `cursor`.

## Export a chapter

To make one file from a chapter, call `exportChapter`. For a publication in a library, give its `publicationId`:

```json
{ "name": "exportChapter", "arguments": { "publicationId": "3", "format": "pdf" } }
```

For a chapter from a source, give the `extensionId` and the `chapterId` from `listRemoteChapters`. `format` is `pdf` or `cbz`. The default is `pdf`.

The answer has a line of text and a `resource_link`:

```text
Test Comic 1.pdf (4029 bytes) is ready for an hour at https://chek.example.org/mcp/downloads/rCIcM7lv…
```

The link needs no token and works for one hour. To keep the file, download it:

```sh
curl -o 'Test Comic 1.pdf' 'https://chek.example.org/mcp/downloads/rCIcM7lv…'
```

A publication that is already one file, such as an EPUB, comes back as that file.

## Handle a failed call

A failed call has `isError: true`. Its text holds the message and a hint:

```text
Chek answered 404: publication 999 does not exist

Check the id. Ids come from list and search operations such as searchPublications, listLibraries and listInstalledExtensions.
```

`structuredContent.error` holds the same failure as data:

```json
{
	"code": "not_found",
	"message": "Chek answered 404: publication 999 does not exist",
	"status": 404,
	"operationId": "getPublication",
	"hint": "Check the id. Ids come from list and search operations such as searchPublications, listLibraries and listInstalledExtensions."
}
```

| Field | Contents |
| --- | --- |
| `code` | The API's error code when the API answered. Otherwise a code from the second table below |
| `message` | What went wrong. The wording can change between releases |
| `status` | The HTTP status, when the API answered |
| `operationId` | The operation that failed |
| `hint` | What to try next |
| `details` | The other fields of the API's error, such as `current` on a `progress_conflict` |

Branch on `code`, not on `message`.

| Code from the API | What to do |
| --- | --- |
| `not_found` | Check the id. A library that the account can't see also answers `not_found` |
| `bad_request` | Read the arguments again with `describeOperation` |
| `forbidden` | The operation needs an admin. Don't retry |
| `progress_conflict` | Another device saved a newer position. `details.current` holds it. Save again with `details.current.revision` as `expectedRevision` only if the person wants to replace it |
| `source_failed`, `source_unavailable` | The extension's source failed. Try again later |

The tools check the arguments before they call the API. These codes mean that nothing reached the API:

| Code | Meaning |
| --- | --- |
| `invalid_arguments` | An argument is missing, has the wrong name, or has the wrong type. The message names every problem |
| `unknown_operation` | No operation has that id. The hint names the ids that are close |
| `unsupported` | The operation takes a file's bytes, which `/mcp` can't send. The package can |
| `export_failed` | `exportChapter` couldn't make the file |

The package adds `not_signed_in`, `unreachable`, `timed_out`, and `unknown_tool`.

A call with a wrong argument name fails like this:

```text
searchPublications: there's no argument query (did you mean q?); q is required.

searchPublications takes cursor, libraryId, limit, q. Read them with describeOperation searchPublications.
```

On `/mcp`, an unknown tool name is a JSON-RPC error with the code `-32602`, not a tool result.

## Offer the ready-made prompts

The server and the package offer four prompts through `prompts/list`. A client that supports MCP prompts shows them to the person, such as `/mcp__chek__reading-now` in Claude Code.

| Prompt | Arguments | What it asks the assistant for |
| --- | --- | --- |
| `reading-now` | None | What the person is reading, and what to pick up next |
| `find` | `title` | A title, searched in the libraries and then in the installed sources |
| `export-chapter` | `title`, and `format` (`pdf` or `cbz`) | A chapter found by title and saved as one file |
| `server-checkup` | None | For admins: scan status, extensions with updates, and unused devices |

To read a prompt's message, send `prompts/get` with its `name` and `arguments`.

## Use the package from a script

The `@readchek/mcp` package runs the same tools from the command line. It needs Node.js 20 or later, and version 0.2.0 or later for what this page describes. For a script, set the server and the account in the environment:

```sh
export CHEK_URL=https://chek.example.org
export CHEK_NAME=sam
export CHEK_PASSWORD='<password>'

npx -y @readchek/mcp call getOverview
npx -y @readchek/mcp call findOperations '{"query":"continue reading"}'
npx -y @readchek/mcp call callOperation '{"operationId":"searchPublications","arguments":{"q":"test comic"}}'
npx -y @readchek/mcp call exportChapter '{"publicationId":"3","format":"cbz"}'
```

The package saves an exported chapter to `~/Downloads` and prints its path. To save files in another folder, set `CHEK_DOWNLOADS`. A failed call exits with status 1.

## Keep an agent from changing data

To offer an agent only the operations that read, set `CHEK_MCP_READ_ONLY=1` for the package. An operation that writes then fails with the code `unknown_operation` and the message `deleteLibrary isn't offered here.`

To offer only some groups of operations, set `CHEK_MCP_TAGS` to their names, such as `Catalog,Progress`.

The server's `/mcp` has no such setting. To limit an agent there, sign it in with a reader account that sees only the libraries it needs. Read [Accounts and access](/self-hosting/users/).

## Give an agent these docs

| File | Contents |
| --- | --- |
| [`/llms.txt`](https://docs.chek.page/llms.txt) | A list of every guide with a one-line description |
| [`/llms-full.txt`](https://docs.chek.page/llms-full.txt) | Every guide in one Markdown file |
| [`openapi.yaml`](https://github.com/readchek/chek/blob/NEXT_RELEASE/openapi.yaml) | The API contract for release NEXT_RELEASE |
