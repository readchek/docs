// The spec uses single-page operation anchors. Starlight publishes a page per operation.
import { readdir } from "node:fs/promises"
import { join } from "node:path"

export async function linkOperations(dist: string) {
  const base = "/api/reference/operations/"
  const directory = join(dist, base)
  const operations = new Set(await readdir(directory, { recursive: true }))
  for (const slug of operations) {
    if (!slug.endsWith("/index.html")) continue
    const page = Bun.file(join(directory, slug))
    const html = await page.text()
    const linked = html.replace(/href="#operation\/([^"]+)"/g, (_, id: string) => {
      const target = id.toLowerCase()
      if (!operations.has(`${target}/index.html`))
        throw new Error(`Unknown API operation ${id} on ${slug}`)
      return `href="${base}${target}/"`
    })
    if (linked !== html) await Bun.write(page, linked)
  }
}
