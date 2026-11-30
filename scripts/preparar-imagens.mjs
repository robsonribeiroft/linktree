// Gera as imagens do site a partir dos arquivos da identidade visual em docs/.
// Só precisa rodar de novo se a identidade visual mudar (docs/ não é versionado).
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { optimize } from "svgo";

const IDV = "docs/IDV Vitória Lisboa Psicóloga";
const SAIDA = "src/assets/imagens";

// O grafismo nunca repete o tom do fundo. As classes do SVG original são:
// .cls-1 branco, .cls-2 azul, .cls-3 e .cls-4 amarelo.
const grafismo = await readFile(`${IDV}/Grafismo/grafismo.svg`, "utf8");
for (const [nome, ocultar] of [
  ["grafismo-sobre-azul", ".cls-2"], // branco e amarelo
  ["grafismo-sobre-claro", ".cls-1"], // azul e amarelo
  ["grafismo-sobre-amarelo", ".cls-3, .cls-4"], // azul e branco
]) {
  const variacao = grafismo.replace("</style>", `${ocultar} { display: none; }</style>`);
  await sharp(Buffer.from(variacao))
    .resize({ width: 900 })
    .webp({ quality: 72, alphaQuality: 80, effort: 6 })
    .toFile(`${SAIDA}/${nome}.webp`);
}

const logo = await readFile("scripts/origem/logo-horizontal.svg", "utf8");
const { data } = optimize(logo, {
  multipass: true,
  floatPrecision: 0,
  plugins: ["preset-default"],
});
// O viewBox permite redimensionar o SVG por CSS.
const comViewBox = data.includes("viewBox")
  ? data
  : data.replace(/<svg([^>]*?)width="(\d+)" height="(\d+)"/, '<svg$1width="$2" height="$3" viewBox="0 0 $2 $3"');

await writeFile(`${SAIDA}/logo-branca.svg`, comViewBox.replace(/#17213a/gi, "#fff"));

await sharp(`${SAIDA}/grafismo-sobre-azul.webp`)
  .resize(180, 180, { fit: "contain", background: "#0e124d" })
  .flatten({ background: "#0e124d" })
  .png()
  .toFile("public/apple-touch-icon.png");

console.log("Imagens geradas em", SAIDA);
