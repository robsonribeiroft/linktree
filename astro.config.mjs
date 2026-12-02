import { execFileSync } from "node:child_process";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { fontes } from "./src/config/fontes.mjs";

// Data da última alteração do conteúdo de cada página, tirada do histórico do Git
// (o workflow usa fetch-depth: 0). Sem histórico, a data é simplesmente omitida.
function ultimaAlteracao(caminhos) {
  try {
    const data = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...caminhos], { encoding: "utf8" }).trim();
    return data || undefined;
  } catch {
    return undefined;
  }
}

function arquivosDaPagina(url) {
  const caminho = new URL(url).pathname;
  if (caminho === "/") return ["src/content", "src/pages/index.astro"];
  if (caminho === "/privacidade/") return ["src/content/paginas/privacidade.md"];
  return [`src/content/servicos/${caminho.replaceAll("/", "")}.md`];
}

export default defineConfig({
  site: "https://vitorialisboa.com",
  trailingSlash: "always",
  integrations: [
    sitemap({
      filter: (pagina) => !pagina.includes("/404"),
      serialize: (item) => ({ ...item, lastmod: ultimaAlteracao(arquivosDaPagina(item.url)) }),
    }),
  ],
  fonts: fontes,
  devToolbar: { enabled: false },
});
