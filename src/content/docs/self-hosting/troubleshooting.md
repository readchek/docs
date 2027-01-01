---
title: Troubleshooting
description: Fix common problems with Chek server.
---

## The server doesn't start

Read the log with `docker logs chek`, or `docker compose logs chek` with Docker Compose. If a setting is wrong, the log names the variable and the reason, such as `CHEK_SETUP_TOKEN: use at least 32 characters`. Fix the variable and start the server again.

If you misspell the name of a `CHEK_` variable, the server starts without it and writes a warning to the log.

## The server runs but doesn't answer

Docker checks the server every 30 seconds. To see the result, run `docker ps`, which shows `healthy` or `unhealthy`. To see why a check fails, run this command:

```sh
docker exec chek chek healthcheck
```

## You forgot the admin's password

To give an account a new password, run this command with the account's name:

```sh
docker exec chek chek reset-password admin
```

The command prints the new password and signs the account out on every device. If no account has that name, the command lists the accounts. You don't need to restart the server. Sign in with the new password, and then change it in **Settings**.

## The setup token isn't in the log

The server writes the token only while it has no accounts. Look further back in `docker logs chek`. Or set your own token in `CHEK_SETUP_TOKEN`, and then create the container again. A restart alone doesn't change a container's variables.

If the admin panel asks you to sign in instead of showing **Set up Chek**, an admin account exists already. Sign in with it. The API answers `409 already_set_up` in the same case.

## A library is empty

1. Check that the library's path is the path inside the container, such as `/library/comics`, not the path on the host.
2. Check that the container can read the files. The image runs as uid 10001, so that user or everyone needs read access.
3. Wait for the scan to finish. In the admin panel, the library's page shows the scan under **Scan**. With the API, `GET /api/v1/libraries` shows the `scan` state of each library.

The library's page in the admin panel lists the files that the last scan couldn't read, with the reason for each one.

The server skips files that aren't a format it reads. It reads EPUB, PDF, CBZ, CBR, CB7, CBT, MOBI, AZW3, FB2, plain text, and Markdown.

## A page or file answers `409 content_changed`

The file changed on disk after the last scan, so the server's page offsets no longer match it. The server has already started a rescan. Try again after the scan.

## Every user gets `429 too_many_attempts`

The server sees all clients at your proxy's address. Set `CHEK_TRUSTED_PROXIES`, as [Tell the server which proxy to trust](/self-hosting/reverse-proxy/#tell-the-server-which-proxy-to-trust) describes. Behind Cloudflare, also set `CHEK_CLIENT_IP_HEADER`.

## The admin panel or the web app answers `404`

The server serves the web app only when `CHEK_WEB_DIR` points at its build. The image sets it. From a source build, follow [Run the app from a source build](/self-hosting/web-app/#run-the-app-from-a-source-build).

## The admin panel says the server is older than the admin panel

The admin panel needs Chek server 0.4.0 or later. [Update the server](/self-hosting/updating-and-backups/), then try again.

## The app or the web app can't connect

- Off your local network, the app needs an `https://` address.
- The web app at app.chek.page connects only to HTTPS servers. Its origin must be in `CHEK_WEB_ORIGINS`, which it is by default. To reach a server on plain HTTP, open the web app on the server itself, at `http://<your server>:8080/`.
- On the device, open `https://<your server>/health`. It should show `{"status":"ok"}`.

## A Komga or Kavita library isn't added

When you add the library, the server checks the address and the credentials. If the check fails, it answers `400 source_check_failed` with the reason from Komga or Kavita.

- Check that the Chek container can reach the URL. Your browser reaching it isn't enough.
- Check that the account has the roles that [Read Komga and Kavita libraries](/self-hosting/komga-and-kavita/) lists.

## An extension's site keeps failing

The site may show a browser challenge. Follow [Let extensions get past site challenges](/self-hosting/extensions/#let-extensions-get-past-site-challenges). If verification works but requests still fail, the site may block your server's outbound address.

## An extension needs a newer Chek

An extension's newer versions can need a newer server than yours. The app then says which release they need, and the API answers `422 extension_needs_newer_server`. To get those versions, update the server. Read [Match extensions to your server version](/self-hosting/extensions/#match-extensions-to-your-server-version).

## Report a problem

To report a problem, fill in the [problem form on readchek/chek](https://github.com/readchek/chek/issues/new?template=bug.yml). Problems with the app, the web app, the server and extensions all go there. The form asks for the server version, how you run the server, and the log lines around the problem. Remove tokens and passwords from the logs first.

To ask a question instead, start a discussion in [readchek/chek discussions](https://github.com/readchek/chek/discussions). If you have no GitHub account, write to support@chek.page.
