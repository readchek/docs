---
title: Upload files
description: Add files to a folder library from the admin panel or over HTTP.
---

An admin can upload files into a folder library. The library's folder must be mounted read-write, without `:ro`.

## Upload from the admin panel

1. Open the library in **Libraries**, and find **Add books**.
2. To put the files in a folder of the library, enter its name in **Folder in the library**. Files in one folder make a series, unless the files name theirs.
3. Click **Choose files** or **Choose a folder**.

The panel sends one file at a time and shows the progress. It leaves out files that Chek can't read, and it shows the reason for each file that the server refuses. Keep the page open until every file is sent.

## Upload over HTTP

Send each file with a `PUT` request:

```sh
curl -X PUT "$SERVER/api/v1/libraries/1/files/Saga/Saga%20001.cbz" \
	-H "Authorization: Bearer $TOKEN" \
	-H 'content-type: application/octet-stream' \
	--data-binary @"Saga 001.cbz"
```

The path after `files/` is where the file goes, relative to the library's folder. The server creates any folder in the path that doesn't exist.

## Rules for uploads

- The file must be a [format that Chek reads](/self-hosting/troubleshooting/#a-library-is-empty), and its contents must match its name.
- Each part of the path must be a plain name. The server refuses `.`, `..`, names that start with `.`, and folders that link outside the library.
- An upload never replaces a file. If a file is already at the path, the server answers `409 file_exists`.
- If the server can't write to the folder, it answers `409 library_read_only`.
- `CHEK_MAX_UPLOAD_BYTES` limits each file. The default is 2 GiB. A larger file answers `413`. Set your [proxy's body limit](/self-hosting/reverse-proxy/#use-nginx) to the same size.

## What happens to the file

The server writes the upload to a hidden temporary file next to its destination, so a scan never reads a partial file. When the upload is complete, the server checks the format, moves the file into place, and adds it to the library.

If a scan of the library is running, the server waits up to 20 seconds for it to finish. After 20 seconds, it answers `202` and adds the file when the scan ends.
