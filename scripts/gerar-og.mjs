// Gera as imagens de compartilhamento (1200×630) em public/og/ usando o Chrome local.
// Rode depois de `npm run build` quando mudar títulos, identidade visual ou fontes.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const dist = pathToFileURL(resolve("dist")).href;
const arquivo = (c) => pathToFileURL(resolve(c)).href;

// Reaproveita as fontes do site compilado, quaisquer que sejam.
const estilosFontes = [...readFileSync("dist/index.html", "utf8").matchAll(/<style>([\s\S]*?)<\/style>/g)]
  .map((m) => m[1])
  .filter((css) => css.includes("@font-face") || css.includes("--fonte-"))
  .join("\n")
  .replaceAll('url("/_astro/', `url("${dist}/_astro/`);

const campo = (md, nome) => md.match(new RegExp(`^${nome}: "?(.*?)"?$`, "m"))?.[1];

const paginas = [
  { id: "inicio", titulo: "Supervisão, perícia e avaliação psicológica" },
  ...readdirSync("src/content/servicos")
    .map((f) => ({ id: f.replace(/\.md$/, ""), md: readFileSync(`src/content/servicos/${f}`, "utf8") }))
    .filter(({ md }) => campo(md, "temPagina") !== "false")
    .map(({ id, md }) => ({ id, titulo: campo(md, "titulo") })),
];

const temp = mkdtempSync(join(tmpdir(), "og-"));
try {
  for (const { id, titulo } of paginas) {
    const html = join(temp, `${id}.html`);
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>
${estilosFontes}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:#0e124d;color:#fff;font-family:var(--fonte-texto);position:relative}
.g{position:absolute;width:620px;right:-150px;top:-20px}
.t{position:absolute;left:72px;top:64px;bottom:64px;width:720px;display:flex;flex-direction:column;justify-content:space-between}
img.logo{width:420px}
h1{margin:0;font-family:var(--fonte-titulo);font-weight:400;font-size:60px;line-height:1.25;color:#ffb243}
p{margin:0;font-size:26px;font-weight:600}
</style>
<img class="g" src="${arquivo("src/assets/imagens/grafismo-sobre-azul.webp")}">
<div class="t"><img class="logo" src="${arquivo("src/assets/imagens/logo-branca.svg")}">
<h1>${titulo}</h1><p>Psicóloga · vitorialisboa.com</p></div>`);
    execFileSync(CHROME, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
      `--user-data-dir=${join(temp, "perfil")}`, "--window-size=1200,630", "--force-device-scale-factor=1",
      "--virtual-time-budget=5000", `--screenshot=${resolve(`public/og/${id}.png`)}`, pathToFileURL(html).href,
    ], { stdio: "ignore", timeout: 60_000 });
    console.log("public/og/" + id + ".png");
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
