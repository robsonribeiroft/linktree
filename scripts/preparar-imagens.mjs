// Gera as imagens do site a partir dos arquivos da identidade visual em docs/.
// Só precisa rodar de novo se a identidade visual mudar (docs/ não é versionado).
import { readFile, writeFile } from "node:fs/promises";
import { optimize } from "svgo";

const IDV = "docs/IDV Vitória Lisboa Psicóloga";
const SAIDA = "src/assets/imagens";

// O grafismo nunca repete o tom do fundo. As classes do SVG original são:
// .cls-1 branco, .cls-2 azul, .cls-3 e .cls-4 amarelo.
// Saída em SVG: pesa pouco depois de otimizado (as camadas que não aparecem são
// removidas, não só escondidas), fica nítido em qualquer tela e é um único arquivo
// por variação, reaproveitado em todas as páginas e pelo cache do navegador.
const grafismo = await readFile(`${IDV}/Grafismo/grafismo.svg`, "utf8");
for (const [nome, remover] of [
  ["grafismo-sobre-azul", [2]], // branco e amarelo
  ["grafismo-sobre-claro", [1]], // azul e amarelo
  ["grafismo-sobre-amarelo", [3, 4]], // azul e branco
]) {
  const camadas = new RegExp(`\\s*<(?:path|polygon) class="cls-(?:${remover.join("|")})"[^>]*/>`, "g");
  const { data } = optimize(grafismo.replace(camadas, ""), {
    multipass: true,
    floatPrecision: 0,
    plugins: ["preset-default"],
  });
  await writeFile(`${SAIDA}/${nome}.svg`, data);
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

console.log("Imagens geradas em", SAIDA);
