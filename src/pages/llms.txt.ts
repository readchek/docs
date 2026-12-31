import { getCollection } from "astro:content"
import type { APIRoute } from "astro"

export const GET: APIRoute = async ({ site }) => {
  const guides = await getCollection("docs", ({ id, data }) => !!id && !data.draft)
  const lines = [
    "# Chek Docs",
    "",
    "> Chek is a book and comic reader. Chek server hosts libraries and syncs reading progress across devices.",
    "",
    "## For assistants",
    "",
    `- [Every guide in one file](${new URL("/llms-full.txt", site)}): The guides below as one Markdown file.`,
    `- [Use Chek from an AI agent](${new URL("/api/agents/", site)}): Connect over MCP, find an operation, call it, and handle errors.`,
    "- [openapi.yaml](https://github.com/readchek/chek/blob/main/openapi.yaml): The API contract, in OpenAPI 3.1.",
    "",
    "## API reference",
    "",
    `- [Chek server HTTP API](${new URL("/api/reference/", site)}): Operations grouped by topic.`,
  ]
  for (const [folder, heading] of Object.entries({
    "get-started": "Get started",
    "self-hosting": "Self-hosting",
    api: "API guides",
    extensions: "Source extensions",
    reader: "Chek Reader",
  })) {
    lines.push("", `## ${heading}`, "")
    for (const { id, data } of guides
      .filter((guide) => guide.id.startsWith(folder + "/"))
      .sort((a, b) => a.id.localeCompare(b.id))) {
      lines.push(`- [${data.title}](${new URL("/" + id + "/", site)}): ${data.description}`)
    }
  }
  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
