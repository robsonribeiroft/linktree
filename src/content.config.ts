import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const servicos = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/servicos" }),
  schema: z.object({
    ordem: z.number(),
    titulo: z.string(),
    tituloMenu: z.string(),
    temPagina: z.boolean().default(true),
    resumo: z.string(),
    /** Informações rápidas (rótulo e valor) exibidas no cartão e na abertura. */
    ficha: z.array(z.object({ rotulo: z.string(), valor: z.string() })).default([]),
    mensagemWhatsapp: z.string(),
    // Obrigatórios para serviços com página própria
    tituloSeo: z.string().max(65).optional(),
    descricaoSeo: z.string().max(160).optional(),
    chamada: z.string().optional(),
    areaAtendimento: z.array(z.string()).default([]),
    perguntas: z.array(z.object({ pergunta: z.string(), resposta: z.string() })).default([]),
  }),
});

const paginas = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/paginas" }),
  schema: z.object({
    titulo: z.string(),
    descricao: z.string().optional(),
  }),
});

export const collections = { servicos, paginas };
