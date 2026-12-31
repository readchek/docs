---
title: Update and back up the server
description: Move to a new release, and keep a copy of the data that you can't rebuild.
---

## Update to a new release

Each release is a tag on `main`, such as `0.7.0`, with an image of the same name. The `latest` tag follows releases, and `edge` follows `main`. Read the [release notes](https://github.com/readchek/chek/releases) before you update.

To update with Docker, pull the image and run the container again with the same volumes:

```sh
docker pull ghcr.io/readchek/chek:latest
docker stop chek && docker rm chek
# Run the same docker run command as before.
```

- With Compose, run `docker compose pull && docker compose up -d`.
- With Dokploy, deploy the application again.

Keep the data volume. The server migrates the database when a new version starts. If a release changes how the server reads files, the migration starts a full rescan. So the first start after an update can scan every library again.

To stay on one release, use its tag, such as `ghcr.io/readchek/chek:0.7.0`. Change the tag when you are ready to update.

## Know what to back up

The data folder holds these files. Your books stay in your own folders, which the server only reads.

| Path | Contents | If you lose it |
| --- | --- | --- |
| `chek.db` | Accounts, libraries, reading positions, bookmarks, highlights, metadata edits, and settings | It's gone. Back it up |
| `extensions/state.db` | The caches and cookies of extensions | Extensions start again from empty. People may need to verify sites again |
| `extensions/*.wasm` | Installed extensions | The server downloads them again |
| `extensions/images/` | Cached covers and pages from extensions | The server fetches them again |
| `covers/` | Cover thumbnails | The next scan makes them again |

## Back up the database

The database uses SQLite's WAL mode. If you copy `chek.db` while the server writes to it, the copy can be incomplete. Use one of these two ways.

To back up with the server stopped, stop it and copy the files. These commands are for the `docker run` setup. Docker Compose puts the project's folder name in front of the volume's name, so run `docker volume ls` to find it. Then use that name in place of `chek-data`, and use `docker compose stop` and `docker compose start`.

```sh
docker stop chek
docker run --rm -v chek-data:/data -v "$PWD":/backup debian:trixie-slim \
	tar czf /backup/chek-data.tgz -C /data chek.db extensions/state.db
docker start chek
```

To back up while the server runs, use the `sqlite3` tool on the host. To find the folder of a Docker volume, run `docker volume inspect chek-data`. You might need `sudo` to read it.

```sh
sqlite3 /path/to/data/chek.db ".backup '/backups/chek.db'"
```

## Restore a backup

The server runs as uid 10001, so that user must own the restored files. If it doesn't, the server stops with `attempt to write a readonly database`.

Stop the server before you restore. If it's still running, it can ignore the restored database without an error.

To restore the archive from a stopped server into the `chek-data` volume, run these commands. With Docker Compose, use your volume's name in place of `chek-data`, and use `docker compose stop` and `docker compose start`.

```sh
docker stop chek
docker run --rm -v chek-data:/data -v "$PWD":/backup debian:trixie-slim sh -c \
	'rm -f /data/chek.db-wal /data/chek.db-shm /data/extensions/state.db-wal /data/extensions/state.db-shm && tar xzf /backup/chek-data.tgz -C /data && chown -R 10001 /data'
docker start chek
```

To restore a `chek.db` that you made with `sqlite3`, follow these steps:

1. Stop the server.
2. Delete `chek.db-wal` and `chek.db-shm` from the data folder.
3. Copy your backup over `chek.db`.
4. Give the file to uid 10001.
5. Start the server.

The extensions themselves aren't in the backup. After you restore into an empty folder, the server downloads the same version of each one again when it starts. People keep their extensions and settings.

If the server can't download an extension, using it fails with the reason, and the web app shows it under **Add or remove sites**. When the extension's repository can be reached again, click **Try again**. Chek 0.6.0 and earlier don't download extensions again. There, each person removes their extensions and adds them again.
