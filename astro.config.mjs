import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { fontes } from "./src/config/fontes.mjs";

export default defineConfig({
  site: "https://vitorialisboa.com",
  trailingSlash: "always",
  integrations: [sitemap({ filter: (pagina) => !pagina.includes("/404") })],
  fonts: fontes,
  devToolbar: { enabled: false },
});
