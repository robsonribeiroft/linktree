// Resumo em texto para agentes de IA (convenção llms.txt), gerado a partir do conteúdo.
// Sem e-mail e sem telefone, por decisão do PRD.
import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { SITE } from "../config/site";
import { caminho, listarServicos } from "../lib/servicos";

// Rebaixa os títulos do Markdown para que caibam sob a seção do serviço.
const rebaixar = (md = "") => md.trim().replace(/^(#{2,4}) /gm, "#$1 ");

export const GET: APIRoute = async () => {
  const servicos = await listarServicos();
  const sobre = await getEntry("paginas", "sobre");
  const trajetoria = await getEntry("paginas", "trajetoria");
  const url = (c: string) => new URL(c, SITE.url).href;

  const linhas = [
    `# ${SITE.nome} — ${SITE.titulacao} (${SITE.crp})`,
    "",
    `> ${SITE.descricao}`,
    "",
    `- Nome completo: ${SITE.nomeCompleto}`,
    `- Local: ${SITE.cidade}, ${SITE.uf}, Brasil`,
    "- Idioma de atendimento descrito no site: português do Brasil",
    `- Contato: [formulário e WhatsApp](${url("/#contato")})`,
    `- LinkedIn: ${SITE.linkedin}`,
    "",
    "## Serviços",
    "",
    ...servicos.map((s) => {
      const ficha = s.data.ficha.map((i) => `${i.rotulo}: ${i.valor}`).join("; ");
      return `- [${s.data.titulo}](${url(caminho(s))}): ${s.data.resumo}${ficha ? ` ${ficha}.` : ""}`;
    }),
    "",
    ...servicos
      .filter((s) => s.data.temPagina)
      .flatMap((s) => [
        `## ${s.data.titulo}`,
        "",
        `Página: ${url(caminho(s))}`,
        "",
        rebaixar(s.body),
        "",
        "### Perguntas frequentes",
        "",
        ...s.data.perguntas.flatMap((p) => [`**${p.pergunta}** ${p.resposta}`, ""]),
      ]),
    "## Sobre",
    "",
    sobre?.body?.trim() ?? "",
    "",
    rebaixar(trajetoria?.body),
    "",
  ];

  return new Response(linhas.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
