// JSON-LD (schema.org). Sem e-mail e sem telefone, por decisão do PRD.
import { SITE } from "../config/site";
import { caminho, type Servico } from "./servicos";

const PESSOA = `${SITE.url}/#vitoria`;
const SITE_ID = `${SITE.url}/#site`;

const absoluto = (c: string) => new URL(c, SITE.url).href;

export function pessoa(servicos: Servico[], imagem?: string) {
  return {
    "@type": "Person",
    "@id": PESSOA,
    name: SITE.nomeCompleto,
    alternateName: SITE.nome,
    jobTitle: SITE.titulacao,
    description: SITE.descricao,
    url: `${SITE.url}/`,
    ...(imagem && { image: imagem }),
    sameAs: [SITE.linkedin],
    identifier: { "@type": "PropertyValue", propertyID: "CRP", value: "11/09635" },
    address: {
      "@type": "PostalAddress",
      addressLocality: SITE.cidade,
      addressRegion: SITE.uf,
      addressCountry: "BR",
    },
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "Universidade Federal da Paraíba" },
      { "@type": "CollegeOrUniversity", name: "Centro Universitário de João Pessoa (UNIPÊ)" },
      { "@type": "EducationalOrganization", name: "Escola de Saúde Pública do Ceará" },
    ],
    memberOf: {
      "@type": "Organization",
      name: "Comissão de Direitos Humanos do Conselho Federal de Psicologia",
    },
    knowsAbout: [
      "Perícia psicológica",
      "Assistência técnica em Psicologia",
      "Avaliação psicológica",
      "Supervisão clínica e psicossocial",
      "Saúde indígena",
      "Psicologia Histórico-Cultural",
    ],
    makesOffer: servicos.map((s) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name: s.data.titulo, url: absoluto(caminho(s)) },
    })),
  };
}

export const website = () => ({
  "@type": "WebSite",
  "@id": SITE_ID,
  url: `${SITE.url}/`,
  name: SITE.nome,
  inLanguage: "pt-BR",
  publisher: { "@id": PESSOA },
});

export function paginaDeServico(s: Servico) {
  const url = absoluto(caminho(s));
  return [
    {
      "@type": "Service",
      "@id": `${url}#servico`,
      name: s.data.titulo,
      description: s.data.descricaoSeo ?? s.data.resumo,
      url,
      provider: { "@id": PESSOA },
      areaServed: s.data.areaAtendimento,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE.url}/` },
        { "@type": "ListItem", position: 2, name: s.data.titulo, item: url },
      ],
    },
    ...(s.data.perguntas.length
      ? [
          {
            "@type": "FAQPage",
            "@id": `${url}#perguntas-frequentes`,
            mainEntity: s.data.perguntas.map((p) => ({
              "@type": "Question",
              name: p.pergunta,
              acceptedAnswer: { "@type": "Answer", text: p.resposta },
            })),
          },
        ]
      : []),
  ];
}
