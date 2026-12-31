---
name: raise-chek-release
description: Bring the docs up to a new Chek server release.
---

1. Read the release notes and compare the two tags in readchek/chek:
   `gh api repos/readchek/chek/compare/<old>...<new> --jq '.commits[].commit.message'`.
2. For each change a user or developer can see, update its page. Check every
   setting, endpoint and default against the code or `openapi.yaml` at the new tag.
3. Set `chekRelease` in `astro.config.ts`.
4. Search `src/content/docs` for the old version number.
5. Run `bun run lint && bun run format:check && bun run check && bun run build`.
