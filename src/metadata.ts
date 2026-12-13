import { defineRouteMiddleware } from "@astrojs/starlight/route-data"

export const onRequest = defineRouteMiddleware(({ locals, site }) => {
  const { head, entry, siteTitle, lang } = locals.starlightRoute
  const canonical = head.find(({ attrs }) => attrs?.rel === "canonical")?.attrs?.href
  if (!site || typeof canonical !== "string") return
  const path = new URL(canonical).pathname
  if (path === "/404/" || path === "/404.html") return

  let { title, description } = entry.data
  // OpenAPI gives every overview the same title and uses the site description for every operation.
  if (path.startsWith("/api/reference/")) {
    const tag = path.match(/\/operations\/tags\/([^/]+)/)?.[1]
    if (tag) {
      const topic = tag === "opds" ? "OPDS" : tag.charAt(0).toUpperCase() + tag.slice(1)
      title = `${topic} API`
      description = `Browse Chek server API operations for ${topic.toLowerCase()}. Open an operation for its request and response details.`
    } else if (path === "/api/reference/") {
      title = "Chek server API reference"
      description =
        "Explore Chek server HTTP endpoints for authentication, libraries, reading progress, annotations and extensions."
    } else {
      description = `${title} with the Chek server API. See the HTTP endpoint, request details and response codes.`
    }
    for (const item of head) {
      if (item.tag === "title") item.content = `${title} | ${siteTitle}`
      if (item.attrs?.property === "og:title") item.attrs.content = title
      if (item.attrs?.property === "og:description" || item.attrs?.name === "description")
        item.attrs.content = description
    }
  }

  const home = path === "/"
  const website = {
    "@id": new URL("/#website", site).href,
    "@type": "WebSite",
    name: siteTitle,
    url: site.href,
  }
  const schema = home
    ? { ...website, description, inLanguage: lang }
    : {
        "@type": "TechArticle",
        headline: title,
        description,
        url: canonical,
        inLanguage: lang,
        isPartOf: website,
      }
  if (home) {
    const type = head.find(({ attrs }) => attrs?.property === "og:type")
    if (type?.attrs) type.attrs.content = "website"
  }
  head.push(
    { tag: "meta", attrs: { name: "robots", content: "max-image-preview:large" } },
    {
      tag: "meta",
      attrs: { property: "og:image", content: "https://chek.page/assets/images/og.jpg" },
    },
    {
      tag: "meta",
      attrs: {
        property: "og:image:alt",
        content: "Chek on iPhone showing the library, a comic and a book.",
      },
    },
    {
      tag: "script",
      attrs: { type: "application/ld+json" },
      content: JSON.stringify({ "@context": "https://schema.org", ...schema }).replaceAll(
        "<",
        "\\u003c",
      ),
    },
  )
})
