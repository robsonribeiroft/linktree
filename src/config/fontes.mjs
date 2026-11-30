// ÚNICO ARQUIVO a alterar para trocar as fontes do site.
// Passo a passo em docs/trocar-fonte.md.
import { fontProviders } from "astro/config";

/** @type {NonNullable<import("astro").AstroUserConfig["fonts"]>} */
export const fontes = [
  {
    // Títulos
    name: "Shrikhand",
    cssVariable: "--fonte-titulo",
    provider: fontProviders.fontsource(),
    weights: [400],
    styles: ["normal"],
    subsets: ["latin"],
    fallbacks: ["Georgia", "serif"],
  },
  {
    // Textos
    name: "Sora",
    cssVariable: "--fonte-texto",
    provider: fontProviders.fontsource(),
    weights: ["100 800"],
    styles: ["normal"],
    subsets: ["latin"],
    fallbacks: ["Arial", "sans-serif"],
  },
];
