import starlight from "@astrojs/starlight"
import { defineConfig } from "astro/config"
import starlightOpenAPI, { openAPISidebarGroups } from "starlight-openapi"

// The server release these pages describe. The API reference is built from
// that release's openapi.yaml, so raise this when the guides catch up with a
// new release, not before.
const chekRelease = "0.7.0"

export default defineConfig({
  site: "https://docs.chek.page",
  integrations: [
    starlight({
      title: "Chek Docs",
      routeMiddleware: "./src/metadata.ts",
      description:
        "Run your own Chek server, build on its API, write source extensions and embed Chek Reader.",
      logo: { src: "./src/assets/mark.svg", alt: "Chek" },
      favicon: "/favicon.svg",
      head: [
        {
          // Wide tables and long paths scroll sideways. Safari doesn't let
          // the keyboard into a scrolling box on its own. Which ones scroll
          // changes with the window, a turned phone and zoom.
          tag: "script",
          attrs: { type: "module" },
          content: `const boxes = document.querySelectorAll(".sl-markdown-content table, .sl-openapi-operation-method-path"); const sizes = new ResizeObserver(() => { for (const box of boxes) if (box.scrollWidth > box.clientWidth) box.tabIndex = 0; else box.removeAttribute("tabindex") }); for (const box of boxes) for (const part of [box, ...box.children]) sizes.observe(part)`,
        },
      ],
      customCss: ["./src/styles/brand.css"],
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/readchek" }],
      editLink: { baseUrl: "https://github.com/readchek/docs/edit/main/" },
      plugins: [
        starlightOpenAPI([
          {
            base: "api/reference",
            schema: `https://raw.githubusercontent.com/readchek/chek/${chekRelease}/openapi.yaml`,
            sidebar: { label: "Reference", operations: { badges: true } },
          },
        ]),
      ],
      sidebar: [
        {
          label: "Get started",
          items: ["get-started/introduction", "get-started/quick-start"],
        },
        {
          label: "Self-hosting",
          items: [
            "self-hosting/install",
            "self-hosting/first-steps",
            "self-hosting/web-app",
            "self-hosting/configuration",
            "self-hosting/reverse-proxy",
            "self-hosting/users",
            "self-hosting/sign-in-providers",
            "self-hosting/komga-and-kavita",
            "self-hosting/opds",
            "self-hosting/uploads",
            "self-hosting/extensions",
            "self-hosting/updating-and-backups",
            "self-hosting/logs",
            "self-hosting/troubleshooting",
          ],
        },
        {
          label: "Extensions",
          items: ["extensions/write-a-source", "extensions/publish-a-repository"],
        },
        {
          label: "Chek Reader",
          items: ["reader/apple", "reader/web"],
        },
        {
          label: "API",
          items: ["api/overview", "api/reading", "api/mcp", "api/agents", ...openAPISidebarGroups],
        },
      ],
    }),
  ],
})
