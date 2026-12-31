# AGENTS.md

Guidance for anyone changing this repository, human or agent. Read it before writing.

## What this is

The public developer documentation for Chek, served at docs.chek.page. It's for people who self-host Chek server, build on its API, write source extensions, or embed Chek Reader. Product direction lives in [readchek/chek's docs/product.md](https://github.com/readchek/chek/blob/main/docs/product.md); the marketing site is [readchek/chek.page](https://github.com/readchek/chek.page).

## Decisions already made

- **Astro Starlight**, built with Bun and deployed to Cloudflare as static files, like chek.page. Pages are Markdown or MDX in `src/content/docs`. Starlight ships no client framework; if a page ever needs an interactive component, write it in SolidJS through `@astrojs/solid-js`, never React or Vue.
- **Sources of truth stay in their repositories.** The API reference is built by `starlight-openapi` from `openapi.yaml` at the chek release named by `chekRelease` in `astro.config.ts`. Don't copy the spec here. Raise `chekRelease` when the guides have caught up with a new release.
- **Describe what's released.** Pages describe what the release in `chekRelease` does, not what's planned or only on `main`.
- **Public only.** Nothing here names private infrastructure, private repositories or anyone's credentials. Design decisions and internal deploys stay in their own repositories' `docs/`.
- **Brand.** Colors and fonts come from chek.page's tokens, set as Starlight variables in `src/styles/brand.css`. Fonts are served from the site, so the page never calls another origin.

## Layout

| Path | Contents |
| --- | --- |
| `src/content/docs/get-started` | What Chek is and the quick start |
| `src/content/docs/self-hosting` | Installing, configuring and running Chek server |
| `src/content/docs/extensions` | Writing a source extension and publishing a repository |
| `src/content/docs/reader` | Adding Chek Reader to an Apple app or a web app, checked against the chek-reader release the pages name |
| `src/content/docs/api` | API guides. The reference under `/api/reference` is generated |
| `astro.config.ts` | Site config, sidebar and the pinned chek release |
| `scripts/cloudflare.ts` | Turns the static build into Cloudflare's prebuilt output |

## Build

```sh
bun install
bun run dev          # http://localhost:4321
bun run lint && bun run format:check && bun run check && bun run build && bun run test:a11y
```

The build fetches `openapi.yaml` from GitHub, so it needs network. Pushes to `main` deploy through `.github/workflows/deploy.yml`. `bun run deploy` builds and publishes from your own machine, after `cf auth login`.

## Gotchas

- Every push to `main` publishes docs.chek.page, so merge only with a maintainer's approval.
- `chekRelease` in `astro.config.ts` must name a tag that exists in readchek/chek, or the build fails.
- Raising `chekRelease` is its own task. Follow `.claude/skills/raise-chek-release`.

## Writing

Pages follow the pstack `technical-writing` and `unslop` skills.

- Give each page one mode. The quick start is a tutorial. Task pages are how-to guides, titled by the task, such as "Serve Chek over HTTPS". Configuration and the API overview are reference. "What Chek is" is explanation.
- Talk to the reader as "you", in the present tense, with one instruction or one thought per sentence. Split sentences longer than about 25 words.
- Put the condition before the instruction: "To pin a release, set `CHEK_IMAGE`."
- No em dashes, semicolons, slashes, or idioms. Never "simply", "easy", or "quickly".
- Use the real name of every variable, endpoint, error code, and file. Call each thing by one name on every page.
- Check every setting, endpoint, and default against the code or `openapi.yaml` at `chekRelease` before you write it down.
- Indent code with tabs, except YAML.
- Every page has a `description` in its front matter. Search and link previews use it.
- Link between pages with root-relative paths that end in `/`, such as `/self-hosting/install/`.

## Pull requests

- Branch from `main`, keep each PR to one change, and merge by squash.
- Fill in the PR template with "Before", "After" and "How" in plain language.
- When a change in chek, chek-reader or app alters something these pages describe, open a PR here too.
