---
title: Write a source
description: Start a source extension with the chek command, implement search, series, chapters and pages, and build it into a repository folder.
---

A source extension teaches Chek server to read series from one site. You write it in Rust and build it to a WebAssembly component. The server runs the component in a sandbox. The component reaches only the sites that it declares.

This page takes you from an empty folder to a built source. To put the result online, read [Publish a repository](/extensions/publish-a-repository/). To run extensions on a server, read [Run extensions](/self-hosting/extensions/).

## Before you start

You need these tools:

- Rust 1.97 or later. To install Rust, use [rustup](https://rustup.rs).
- The `chek` command.

Chek 0.8.0 comes with the command built for three kinds of computer:

| Computer | Target |
| --- | --- |
| Mac with Apple silicon | `aarch64-apple-darwin` |
| Linux on x86-64 | `x86_64-unknown-linux-gnu` |
| Linux on ARM64 | `aarch64-unknown-linux-gnu` |

To install the command, set `TARGET` to your computer's target and run these commands. They put `chek` in Cargo's folder, which rustup adds to your `PATH`.

```sh
TARGET=aarch64-apple-darwin
curl -fsSL https://github.com/readchek/chek/releases/download/0.8.0/chek-$TARGET.tar.gz | tar -xz -C ~/.cargo/bin
```

On any other computer, compile the command instead. This takes a few minutes:

```sh
cargo install --locked --git https://github.com/readchek/chek --tag 0.8.0 chek-cli
```

## Start a source

To make a source crate, run `chek ext new` with a name:

```sh
chek ext new my-source
cd my-source
```

The crate builds as it stands. Its functions read a made-up site at `example.com`, so replace the addresses and field names with your site's. On the first build, rustup adds the WebAssembly target that the crate's `rust-toolchain.toml` names. For a crate without that file, run `rustup target add wasm32-wasip2`.

The crate depends on `chek-extension`, the SDK that holds the contract's types and request helpers. Its `src/lib.rs` implements `Guest` for one type and exports it with `export_source!`.

For finished sources to copy from, read [Chek's own extensions](https://github.com/readchek/extensions). Pepper&Carrot reads chapters and pages from a site's HTML. Project Gutenberg Classics serves EPUB books.

## Describe the source

`manifest` tells the server what the source is. The server reads it without network access.

```rust
fn manifest() -> Manifest {
	Manifest {
		id: "com.example.my-source".into(),
		name: "My Source".into(),
		version: env!("CARGO_PKG_VERSION").into(),
		sites: vec!["example.com".into(), "images.example.com".into()],
		languages: vec!["en".into()],
		capabilities: vec![],
	}
}
```

- Give `id` in reverse-DNS form, with a domain that you own. The id must be unique across every repository.
- List in `sites` every host that the source fetches from, image hosts included. A request to any other host fails. To allow every subdomain of `example.com`, list `*.example.com`. That doesn't include `example.com` itself. Write only the host, without `https://`.
- To read a site behind a browser challenge, add `Capability::Browser` to `capabilities`. The server's admin sets up [how challenges are solved](/self-hosting/extensions/#let-extensions-get-past-site-challenges).

## Read the site

Implement these four functions. Each one returns the site's own ids, which the server passes back to you later.

| Function | What it returns |
| --- | --- |
| `search(query, page, content_ratings)` | One page of series that match `query`, and whether more pages exist |
| `series(id)` | One series: its title, cover and details |
| `chapters(series_id)` | Every chapter of the series |
| `pages(chapter_id)` | The chapter's page images, in reading order |

Return each image as a URL, with any headers that the site needs. The server fetches and caches the images. The app never contacts the site.

When the site doesn't give a value, use `None`, an empty `vec![]`, or `false` for `official`. In a `Series` or a `Chapter`, you can end with `..Default::default()` to leave out those fields.

| Type | Fields |
| --- | --- |
| `SeriesItem` | `id`, `title`, `cover`, `content_rating` |
| `Series` | `id`, `title`, `summary`, `cover`, `contributors`, `reading_direction`, `status`, `year`, `tags`, `content_rating` |
| `Chapter` | `id`, `title`, `number`, `version`, `published`, `language`, `release_group`, `official` |

[`source.wit`](https://github.com/readchek/chek/blob/0.8.0/crates/chek-sources/wit/source.wit) describes each field. To make an image from its URL, call `image(url)`.

To fetch and parse a response, use `Get`:

```rust
let found: Value = Get::new(format!(
	"https://example.com/api/search?q={}&page={page}",
	encode(&query)
))
.cache(600)
.json()?;
```

`cache` takes seconds. The server answers a repeated request from its cache for that long. Cache listings. Don't cache a response that holds a short-lived token.

Two stores keep values between calls, and both survive a server restart. `cache` holds values that you choose. `cookies` holds the cookie jar that every request sends.

### List every release of a chapter

Each `Chapter` that you return is one release. When a site has several releases of chapter 12, return all of them. The server groups releases by `number` and shows one chapter with a choice of releases.

- Set `language` to the release's BCP 47 tag, not the series' original language.
- Set `release_group` to who released it, where the site says.
- Set `official` when the publisher released it.
- Keep `version` for a revision of the content, which changes when the pages change. A group's name doesn't belong there.

### Honor content ratings

`search` receives the content ratings that the reader chose to see. The list runs from `Safe` through `Suggestive` and `Erotica` to `Pornographic`, and it is never empty.

- If the site can filter by rating, ask it for only those ratings. Then each page of results stays full.
- Set `content_rating` on each `SeriesItem` and `Series` where the site rates its series.
- If the site doesn't rate a series, leave `content_rating` as `None`. The server keeps unrated results and drops results rated outside the reader's choice.

### Leave images as they are

`transform_image` lets a source change an image after the server fetches it. If your source doesn't change images, return `Ok(None)`, as the new crate does.

## Serve books instead of pages

If the source's chapters are books, such as EPUB or PDF files, also implement `chek_extension::ChapterContent`. Export it with `chek_extension::export_chapter_content!(YourSource)` next to `export_source!`.

- `formats` lists what the chapters come in: `ContentFormat::Images`, `Epub` or `Pdf`. The server reads it without network access.
- `read(chapter_id)` returns a `Reading`. For a book, its content is `Content::File` with an `Asset`. For image chapters, its content is `Content::Pages`.
- An `Asset` holds the URL and headers that the server downloads the file with, and the file's format. Its `id` stays the same on every call and changes when the file changes.
- For an openly licensed publication, fill `rights` with the license, an HTTPS link to it, the credit it asks for, and an HTTPS link to the publication's page. Readers see them with the chapter.

The server downloads a file only from the manifest's sites. A file can be up to 128 MiB and must arrive within five minutes. The server refuses a file that doesn't start as its format does, such as a sign-in page.

Respect each site's terms for automated downloads. Prefer the catalogs and mirrors that the site offers for them.

## Try the source

To run the source on your own computer, give it something to search for:

```sh
chek ext try "some title"
```

The command builds the source and runs it in the same sandbox as the server, with the same limits. It searches, opens the first series and its first chapter, and fetches the first page or the book. It prints each request and each answer with its time, and it stops at the first call that fails. It also prints what your source writes with `eprintln!` and `dbg!`, and where the source panicked.

- To start from a series or a chapter, add `--series <id>` or `--chapter <id>`.
- To choose one source in a workspace, add `--source <crate>`.

The command can't change images, so install the source on a server to check `transform_image`. To read a site behind a browser challenge, set `CHEK_BROWSER_SOLVER_URL` to your solver, as on a server.

## Build the source

To build every source in the folder, run this command:

```sh
chek ext build
```

The command writes a repository to `dist`: each component, and an `index.json` that lists them. It fails if a source doesn't build, doesn't answer `manifest`, or has a manifest that a server would refuse.

Raise the crate's version in `Cargo.toml` for every change. A server offers an update only when the index lists a new version.

## Next steps

- To put `dist` online, read [Publish a repository](/extensions/publish-a-repository/).
- For readers' comments, chapter lists that arrive in pages, interactive pages and image transforms, read the [extension README](https://github.com/readchek/chek/blob/main/extensions/README.md).
