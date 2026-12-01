# vitorialisboa.com

Site estático feito com [Astro](https://astro.build), publicado no GitHub Pages.

## Rodar localmente

```sh
nvm use          # Node 24 (ver .nvmrc)
npm install
npm run dev      # http://localhost:4321
```

## Onde alterar

| O quê | Arquivo |
|-------|---------|
| Textos e perguntas frequentes dos serviços | `src/content/servicos/*.md` |
| Sobre, trajetória e privacidade | `src/content/paginas/*.md` |
| Nome, chamada e WhatsApp | `src/config/site.ts` |
| Fontes | `src/config/fontes.mjs` |
| Cores e layout | `src/styles/global.css` |
| Cabeçalho e logo que acompanha a rolagem | `src/lib/cabecalho.ts` |
| Formulário (envio) | `apps-script/` (ver o README da pasta) |

A chamada da abertura também aparece em `src/pages/index.astro`.

## Antes de publicar

```sh
npm test         # regras do formulário
npm run check    # tipos
npm run build
npm run verify   # âncoras, links, contato, dados expostos e termos vedados
```

Se mudar a identidade visual, rode `npm run icones` (favicon e ícones) e `npm run og`
(imagens de compartilhamento, com o Chrome instalado) e depois `npm run build` novamente.
Os dois usam os grafismos de `docs/` e as imagens geradas ficam em `public/`.

A publicação acontece ao integrar na `main`. Ela depende das variáveis descritas em
`apps-script/README.md`.

## Cuidados de conteúdo

- O grafismo nunca repete o tom do fundo: use a variação `grafismo-sobre-*` correspondente.
- Nome completo, "psicóloga" e CRP sempre visíveis.
- Sem depoimentos, preços como atrativo ou promessa de resultado.
- E-mail e número de WhatsApp não aparecem como texto.
- A pasta `docs/` não é versionada.
