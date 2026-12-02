import { getCollection, getEntry, render, type CollectionEntry } from "astro:content";

export type Servico = CollectionEntry<"servicos">;

export async function listarServicos(): Promise<Servico[]> {
  const todos = await getCollection("servicos");
  return todos.sort((a, b) => a.data.ordem - b.data.ordem);
}

export async function conteudoPagina(id: "sobre" | "trajetoria" | "privacidade") {
  const entrada = await getEntry("paginas", id);
  if (!entrada) throw new Error(`Conteúdo não encontrado: src/content/paginas/${id}.md`);
  const { Content } = await render(entrada);
  return { dados: entrada.data, Content };
}

export const caminho = (s: Servico) =>
  s.data.temPagina ? `/${s.id}/` : `/#${s.id}`;
