// Gera os ícones do site (favicon, ícones de 192 e 512 px e ícone do iPhone) a partir do
// grafismo da identidade visual: traços brancos e amarelos sobre o azul da marca.
// Precisa dos arquivos de docs/ (não versionado). Rode de novo só se a identidade mudar.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const GRAFISMO = "docs/IDV Vitória Lisboa Psicóloga/Grafismo/grafismo.svg";
const AZUL = "#0e124d";
const LADO = 1024;
// O grafismo ocupa quase todo o quadro e passa um pouco das bordas: em 16 px, traços
// maiores se leem melhor do que a figura inteira.
const ZOOM = 1.2;
const FOLGA = 0.04;

// .cls-2 é o azul-escuro do arquivo original; sem ele sobram branco e amarelo.
const svg = (await readFile(GRAFISMO, "utf8")).replace("</style>", ".cls-2 { display: none; }</style>");
const grafismo = await sharp(Buffer.from(svg), { density: 144 }).resize({ height: 2400 }).png().toBuffer();

async function quadrado() {
  const alvo = Math.round(LADO * (1 - 2 * FOLGA) * ZOOM);
  const peca = await sharp(grafismo).resize({ height: alvo }).toBuffer();
  const { width, height } = await sharp(peca).metadata();
  const esq = Math.round((LADO - width) / 2);
  const topo = Math.round((LADO - height) / 2);
  // Recorta o que passa das bordas do quadro.
  const recorte = { left: Math.max(0, -esq), top: Math.max(0, -topo) };
  const recortada = await sharp(peca)
    .extract({
      ...recorte,
      width: Math.min(width - recorte.left, LADO - Math.max(0, esq)),
      height: Math.min(height - recorte.top, LADO - Math.max(0, topo)),
    })
    .toBuffer();
  return sharp({ create: { width: LADO, height: LADO, channels: 4, background: AZUL } })
    .composite([{ input: recortada, left: Math.max(0, esq), top: Math.max(0, topo) }])
    .png()
    .toBuffer();
}

const cheio = await quadrado();
const cantos = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${LADO}" height="${LADO}"><rect width="${LADO}" height="${LADO}" rx="${LADO * 0.22}"/></svg>`,
);
const arredondado = await sharp(cheio).composite([{ input: cantos, blend: "dest-in" }]).png().toBuffer();

const redimensionar = (origem, tamanho) =>
  sharp(origem).resize(tamanho, tamanho, { kernel: "lanczos3" }).sharpen({ sigma: 0.5 }).png({ compressionLevel: 9 }).toBuffer();

// O iPhone arredonda sozinho: o ícone vai de ponta a ponta.
await writeFile("public/apple-touch-icon.png", await redimensionar(cheio, 180));
await writeFile("public/icon-192.png", await redimensionar(arredondado, 192));
await writeFile("public/icon-512.png", await redimensionar(arredondado, 512));

// favicon.ico com PNGs de 16, 32 e 48 px (48 é múltiplo exigido pelo Google).
const tamanhos = [16, 32, 48];
const imagens = await Promise.all(tamanhos.map(async (tamanho) => ({ tamanho, png: await redimensionar(arredondado, tamanho) })));
const cabecalho = Buffer.alloc(6);
cabecalho.writeUInt16LE(1, 2); // tipo: ícone
cabecalho.writeUInt16LE(imagens.length, 4);
let deslocamento = 6 + 16 * imagens.length;
const entradas = imagens.map(({ tamanho, png }) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(tamanho, 0);
  e.writeUInt8(tamanho, 1);
  e.writeUInt16LE(1, 4); // planos
  e.writeUInt16LE(32, 6); // bits por pixel
  e.writeUInt32LE(png.length, 8);
  e.writeUInt32LE(deslocamento, 12);
  deslocamento += png.length;
  return e;
});
await writeFile("public/favicon.ico", Buffer.concat([cabecalho, ...entradas, ...imagens.map((i) => i.png)]));

console.log("public/favicon.ico, icon-192.png, icon-512.png, apple-touch-icon.png");
