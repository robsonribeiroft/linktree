// Confere os critérios de aceite verificáveis no site compilado (dist/).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SITE = "https://vitorialisboa.com";
const falhas = [];
const falha = (onde, o) => falhas.push(`${onde}: ${o}`);

const listar = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const c = join(dir, n);
    return statSync(c).isDirectory() ? listar(c) : [c];
  });

const arquivos = listar("dist");
const esperadas = ["/", "/supervisao/", "/avaliacao-psicologica-pericia/", "/psicoterapia/", "/privacidade/"];
const arquivoDe = (caminho) => join("dist", caminho.endsWith("/") ? `${caminho}index.html` : caminho);
const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

for (const c of [...esperadas.map(arquivoDe), "dist/404.html", "dist/robots.txt", "dist/sitemap-index.xml", "dist/llms.txt", "dist/CNAME"]) {
  if (!existsSync(c)) falha(c, "não foi gerado");
}

const titulos = new Set();
for (const arquivo of arquivos.filter((a) => a.endsWith(".html"))) {
  const html = readFileSync(arquivo, "utf8");
  const e404 = arquivo.endsWith("404.html");
  if (!html.includes('<html lang="pt-BR"')) falha(arquivo, "sem lang pt-BR");
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) falha(arquivo, "deve ter exatamente um h1");
  if (!ids(html).includes("contato")) falha(arquivo, "sem bloco de contato");
  const repetidos = ids(html).filter((id, i, todos) => todos.indexOf(id) !== i);
  if (repetidos.length) falha(arquivo, `ids repetidos: ${repetidos}`);
  if (!html.includes("CRP 11/09635") || !html.includes("Vitória Christine Lisboa de Andrade"))
    falha(arquivo, "sem nome completo e CRP");

  const titulo = html.match(/<title>([^<]*)<\/title>/)?.[1];
  if (!titulo || titulos.has(titulo)) falha(arquivo, "título ausente ou repetido");
  titulos.add(titulo);
  const descricao = html.match(/name="description" content="([^"]*)"/)?.[1];
  if (!descricao || descricao.length > 160) falha(arquivo, `descrição ausente ou longa (${descricao?.length})`);
  if (!e404 && !html.includes('rel="canonical"')) falha(arquivo, "sem URL canônica");
  const og = html.match(/property="og:image" content="([^"]*)"/)?.[1];
  if (!og || !existsSync(join("dist", new URL(og).pathname))) falha(arquivo, `imagem de compartilhamento ausente: ${og}`);

  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  try {
    JSON.parse(jsonLd);
  } catch {
    falha(arquivo, "dados estruturados inválidos");
  }

  for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
    if (!/\salt(=|\s|>)/.test(img)) falha(arquivo, `imagem sem alt: ${img.slice(0, 80)}`);
    if (!/\swidth=/.test(img) || !/\sheight=/.test(img)) falha(arquivo, `imagem sem dimensões: ${img.slice(0, 80)}`);
  }

  // Links internos e âncoras
  for (const [, href] of html.matchAll(/<(?:a|link)\b[^>]*?\shref="([^"]+)"/g)) {
    if (!/^(\/(?!\/)|#)/.test(href)) continue;
    const [caminho, ancora] = href.split("#");
    const destino = caminho ? arquivoDe(caminho) : arquivo;
    if (!existsSync(destino)) falha(arquivo, `link quebrado: ${href}`);
    else if (ancora && !ids(readFileSync(destino, "utf8")).includes(ancora)) falha(arquivo, `âncora inexistente: ${href}`);
  }
}

// E-mail e WhatsApp não aparecem como informação; sem métricas; termos vedados.
for (const arquivo of arquivos.filter((a) => /\.(html|txt|xml|js|css|svg)$/.test(a))) {
  const texto = readFileSync(arquivo, "utf8");
  if (/vitoria[a-z._]*@|@(gmail|hotmail)\.com|mailto:/i.test(texto)) falha(arquivo, "endereço de e-mail exposto");
  const semBotoes = texto.replace(/href="https:\/\/wa\.me\/5588996433360\?text=[^"]*"/g, "");
  if (/9\s?9643[\s.-]?3360|996433360|9643-3360/.test(semBotoes)) falha(arquivo, "número de WhatsApp fora dos botões");
  if (/googletagmanager|google-analytics|gtag\(|fbevents|cloudflareinsights/i.test(texto))
    falha(arquivo, "script de métricas ou anúncios");
  const vedado = texto.match(/premium|validação psicológica|análise prévia|especialista em(?! Psicologia da Saúde)|Agrandir|calendly|instagram/i);
  if (vedado) falha(arquivo, `termo vedado: ${vedado[0]}`);
}

const robots = readFileSync("dist/robots.txt", "utf8");
if (!robots.includes(`Sitemap: ${SITE}/sitemap-index.xml`) || /Disallow:\s*\//.test(robots))
  falha("robots.txt", "sem sitemap ou com bloqueio");

if (falhas.length) {
  console.error(`${falhas.length} falha(s):\n- ${falhas.join("\n- ")}`);
  process.exit(1);
}
console.log(`Site verificado: ${arquivos.length} arquivos, sem falhas.`);
