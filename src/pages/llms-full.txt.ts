import { getCollection } from "astro:content"
import type { APIRoute } from "astro"

// Every guide as one Markdown file, for an assistant that reads the docs whole
// instead of following the links in llms.txt. The API reference is left out:
// openapi.yaml is the better source for it.
const folders = ["get-started", "self-hosting", "api", "extensions", "reader"]

export const GET: APIRoute = async ({ site }) => {
  const guides = await getCollection("docs", ({ id, data }) => id.includes("/") && !data.draft)
  const parts = [
    "# Chek Docs",
    "",
    "> Chek is a book and comic reader. Chek server hosts libraries and syncs reading progress across devices.",
    "",
    `The API reference isn't in this file. Read it at ${new URL("/api/reference/", site)}.`,
  ]
  for (const { id, data, body } of guides.sort(
    (a, b) =>
      folders.indexOf(a.id.split("/")[0] ?? "") - folders.indexOf(b.id.split("/")[0] ?? "") ||
      a.id.localeCompare(b.id),
  )) {
    parts.push(
      "",
      "---",
      "",
      `# ${data.title}`,
      "",
      `Source: ${new URL("/" + id + "/", site)}`,
      "",
      (body ?? "").trim(),
    )
  }
  return new Response(parts.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
