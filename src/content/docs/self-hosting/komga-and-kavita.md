---
title: Read Komga and Kavita libraries
description: Add a Komga or Kavita server as a Chek library, and keep reading progress the same in both.
---

An admin can add a [Komga](https://komga.org) or [Kavita](https://www.kavitareader.com) server as a library. Everyone who has the library reads what one Komga or Kavita account can see. Chek fetches pages and files from that server on each request, so the files stay only on the Komga or Kavita server.

Create an account in Komga or Kavita for Chek to use. Chek checks the credentials before it adds the library. It stores them on the server and never returns them from the API.

To add the library in the admin panel, open **Libraries** and click **Add library**. Then choose **A Komga server** or **A Kavita server**, and fill in the same details that the steps below send to the API.

## Add a Komga library

The Komga account needs the page streaming role and the file download role.

1. Create an API key for the account in Komga.
2. Add the library:

   ```sh
   curl -X POST $SERVER/api/v1/libraries \
   	-H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
   	-d '{"name": "Komga", "komga": {"url": "http://komga:25600", "apiKey": "<key>"}}'
   ```

The `url` is the address of Komga as the Chek container sees it, including any path that Komga is served under.

- To sign in with the account's email and password instead of a key, send `username` and `password`.
- To read only some Komga libraries, send their ids in `libraryIds`.

Chek reads Komga's series and the books that Komga has finished analyzing. Komga always sends whole files, even when a reader asks for a byte range.

## Add a Kavita library

The Kavita account needs the download role.

1. Copy the account's API key from its settings page in Kavita.
2. Add the library:

   ```sh
   curl -X POST $SERVER/api/v1/libraries \
   	-H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
   	-d '{"name": "Kavita", "kavita": {"url": "http://kavita:5000", "apiKey": "<key>"}}'
   ```

To read only some Kavita libraries, send their numeric ids in `libraryIds`.

Chek makes one publication for each Kavita chapter. If the file's own metadata has no title, Chek names it by its kind. A file that holds a whole volume is "Volume 1", a single chapter is "Chapter 12", and a special keeps its name. Volumes come first, then the single chapters, then the specials, as in Kavita.

Chek 0.7.0 and earlier can't read current Kavita versions, such as 0.9.2. To use one of them, update to Chek 0.8.0 or later.

## If Chek refuses the address

Chek checks the address before it adds the library. These two messages mean that the address is wrong. For Kavita, they name Kavita.

- `the answer isn't Komga's; check the address`: another program answers at that address. Check the port and the path.
- `the address sends Chek on to` another address: if Komga is at that other address, use it instead. This often happens when an `http://` address leads to an `https://` one. Chek doesn't follow the redirect, so it never sends the credentials to another server.

## Sync a library

Komga and Kavita can't tell Chek about changes, so Chek syncs on its own. A sync runs in three cases:

- When the server starts.
- Every `CHEK_SOURCE_SYNC_MINUTES` minutes. The default is 60. A value of `0` turns off the timer.
- When an admin sends `POST /api/v1/libraries/{libraryId}/scan`.

A sync reads a book again only if the book, its file, or its series changed. A book that has gone from Komga or Kavita becomes unavailable, but Chek doesn't delete it. If the book comes back, its reading position is still there. Chek keeps bookmarks, highlights, metadata edits, and every place that someone saved in Chek, so a sync doesn't change them.

## Change the address or the key

If the Komga or Kavita server moves, or its account or key changes, open the library in the admin panel. Under **Address and sign-in**, fill in the new details and click **Save sign-in**. Chek checks them before it saves them, and then syncs the library. Everyone keeps their progress.

With the API, send the `komga` or `kavita` object to `PATCH /api/v1/libraries/{libraryId}`. Send the credentials each time. If you leave out `libraryIds` or `writeProgress`, they stay as they are.

## Share reading progress

Chek shares reading progress between the admin who added the library and the Komga or Kavita account. It shares only that admin's progress, because every reader of the library uses the one account.

To turn off both directions, send `"writeProgress": false` when you add the library.

### From Chek to Komga or Kavita

Chek writes the admin's progress back to the account. Then Komga's or Kavita's own apps resume where Chek stopped.

- For Komga, Chek sends EPUB positions as Readium locators. It sends comics and PDFs as a page number.
- For Kavita, Chek sends comics and PDFs as a page number. Kavita stores a book's position in a form that a Readium locator can't express. So Chek writes a book back only when the book is finished.

When that admin finishes a book or marks it as finished, Chek marks it as read. When that admin marks it as unread, Chek marks it as unread there too. If Komga or Kavita refuses a write, Chek logs it and doesn't try again.

### From Komga or Kavita to Chek

Each sync takes the account's places into Chek, for books that the admin has read only in Komga or Kavita. A book in progress then shows on Reading Now, and a finished book is finished.

After the admin reads or marks a book in Chek, Chek keeps its own place. A later place in Komga or Kavita doesn't replace it.

- From Komga, Chek takes places in comics, PDFs, and EPUBs.
- From Kavita, Chek takes places in comics and PDFs. It takes a book only when the book is finished.
