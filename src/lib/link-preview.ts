// What a shared adibdex.com link shows on WhatsApp, Discord, X and the like: the latest big
// feature, not the site's general description. Only the home page uses it; every other page keeps
// its own preview. Change it only when a big feature ships (not for fixes), then redraw the
// picture with `npm run preview:image` (scripts/generate-link-preview.mjs).
// Link previews do not run JavaScript and are read in Portuguese (the prerendered pages are), so
// the English text only shows when someone copies the link from the app in English.

export interface LinkPreview {
  /** The feature's own page (no trailing slash): its shared link also gets the picture. */
  page: string;
  /** Picture file name in public/previa/. A new name per feature, so apps don't keep the old one cached. */
  image: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  imageAlt: string;
  /** What the picture shows (only the picture script reads it). */
  card: {
    kicker: string;
    name: string;
    badge: string;
    text: string;
    /** Pokémon numbers of the team in the picture (pixel sprites). */
    team: number[];
    cta: string;
    /** Right side of the picture: a 6×6 battle (default) or the Extras tools. */
    panel?: 'battle' | 'extras';
    /** Extras panel: team members that fainted, and catch chances to show (ball, chance). */
    fainted?: number[];
    balls?: [string, string][];
  };
}

export const LINK_PREVIEW: LinkPreview = {
  page: '/extras',
  image: 'extras-nuzlocke-captura.png',
  title: 'Novo na AdibDex: Nuzlocke Tracker e Calculadora de Captura',
  titleEn: 'New on AdibDex: Nuzlocke Tracker and Catch Rate Calculator',
  description:
    'Acompanhe seu Nuzlocke rota por rota e mande os sobreviventes para o Team Builder. E veja a chance exata de cada Poké Ball em qualquer jogo. Grátis, sem cadastro.',
  descriptionEn:
    'Track your Nuzlocke route by route and send the survivors to the Team Builder. And see the exact chance of every Poké Ball in any game. Free, no sign-up.',
  imageAlt:
    'Extras da AdibDex: Nuzlocke Tracker com os sobreviventes do time e Calculadora de Captura com a chance de cada Poké Ball',
  card: {
    kicker: 'Novo na tela inicial',
    name: 'Extras',
    badge: 'Nuzlocke',
    text: 'Nuzlocke Tracker com um encontro por rota e os sobreviventes direto no Team Builder. E a chance exata de cada Poké Ball.',
    team: [6, 25, 130, 65, 143, 18],
    cta: 'adibdex.com/extras',
    panel: 'extras',
    fainted: [5],
    balls: [
      ['quick', '76,0%'],
      ['dusk', '61,4%'],
      ['ultra', '43,8%'],
    ],
  },
};

const ORIGIN = 'https://adibdex.com';

export const LINK_PREVIEW_IMAGE = `${ORIGIN}/previa/${LINK_PREVIEW.image}`;

/** The picture of every other page without one of its own. */
export const DEFAULT_PREVIEW_IMAGE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png';
export const DEFAULT_PREVIEW_IMAGE_ALT = 'Pikachu — Pokémon #0025';

/** Picture and its description for a page's shared link (path without trailing slash). */
export function previewImageFor(path: string) {
  return path === '/' || path === LINK_PREVIEW.page
    ? { image: LINK_PREVIEW_IMAGE, alt: LINK_PREVIEW.imageAlt }
    : { image: DEFAULT_PREVIEW_IMAGE, alt: DEFAULT_PREVIEW_IMAGE_ALT };
}

export const LINK_PREVIEW_IMAGE_WIDTH = 1200;
export const LINK_PREVIEW_IMAGE_HEIGHT = 630;
