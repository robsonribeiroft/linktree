// Gera as imagens de compartilhamento (1200×630) em public/og/ usando o Chrome local.
// O protagonista é o grafismo da identidade visual; o título da página já aparece ao lado
// da imagem nas redes, então a imagem leva só a logo.
// Precisa dos arquivos de docs/ (não versionado). Rode `npm run og` se a identidade mudar.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const GRAFISMOS = "docs/IDV Vitória Lisboa Psicóloga/Grafismo";
const arquivo = (c) => pathToFileURL(resolve(c)).href;

// Cada página usa uma versão do grafismo da identidade visual, sempre em tons que
// contrastam com o azul do fundo.
const VERSOES = {
  inicio: { arquivo: "grafismo.svg", escondeAzulEscuro: true, giro: 0 }, // branco e amarelo
  supervisao: { arquivo: "amarelo.svg", giro: 0 },
  "avaliacao-psicologica-pericia": { arquivo: "branco.svg", giro: 0 },
  psicoterapia: { arquivo: "grafismo.svg", escondeAzulEscuro: true, giro: -28 },
};

const paginas = [
  "inicio",
  ...readdirSync("src/content/servicos")
    .map((f) => ({ id: f.replace(/\.md$/, ""), md: readFileSync(`src/content/servicos/${f}`, "utf8") }))
    .filter(({ md }) => !/^temPagina: false$/m.test(md))
    .map(({ id }) => id),
];

const dataUri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const temp = mkdtempSync(join(tmpdir(), "og-"));
try {
  for (const id of paginas) {
    const versao = VERSOES[id];
    if (!versao) throw new Error(`Defina a versão do grafismo de "${id}" em VERSOES.`);
    let svg = readFileSync(`${GRAFISMOS}/${versao.arquivo}`, "utf8");
    if (versao.escondeAzulEscuro) svg = svg.replace("</style>", ".cls-2 { display: none; }</style>");

    const html = join(temp, `${id}.html`);
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{background:#0e124d;position:relative}
.g{position:absolute;height:840px;right:-130px;top:-105px;transform:rotate(${versao.giro}deg)}
.logo{position:absolute;left:84px;top:50%;width:460px;transform:translateY(-50%)}
</style>
<img class="g" src="${dataUri(svg)}">
<img class="logo" src="${arquivo("src/assets/imagens/logo-branca.svg")}">`);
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
