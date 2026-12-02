export const SITE = {
  url: "https://vitorialisboa.com",
  nome: "Vitória Lisboa",
  nomeCompleto: "Vitória Christine Lisboa de Andrade",
  titulacao: "Psicóloga",
  crp: "CRP 11/09635",
  chamada: "Psicóloga · Supervisão, perícia e avaliação psicológica",
  descricao:
    "Vitória Lisboa, psicóloga em Fortaleza (CRP 11/09635): supervisão clínica e psicossocial, avaliação psicológica, inclusive perícia, e psicoterapia on-line.",
  cidade: "Fortaleza",
  uf: "CE",
  linkedin: "https://www.linkedin.com/in/vitorialisboapsi/",
} as const;

// O número é usado somente no destino dos botões: nunca o escreva em textos,
// nos dados estruturados ou no llms.txt.
const NUMERO_WHATSAPP = "5588996433360";

export const MENSAGEM_PADRAO =
  "Olá, Vitória! Vim pelo site e gostaria de mais informações.";

export function linkWhatsapp(mensagem: string = MENSAGEM_PADRAO): string {
  return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
}

export const FORMULARIO = {
  endpoint: import.meta.env.PUBLIC_FORM_ENDPOINT ?? "",
  turnstileSiteKey: import.meta.env.PUBLIC_TURNSTILE_SITE_KEY ?? "",
};
