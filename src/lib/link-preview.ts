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
  };
}

export const LINK_PREVIEW: LinkPreview = {
  page: '/jogos/mestre-pokemon',
  image: 'mestre-pokemon-hard.png',
  title: 'Novo na AdibDex: Mestre Pokémon Hard',
  titleEn: 'New on AdibDex: Pokémon Master Hard',
  description:
    'Todo treinador com 6 Pokémon, sem trocar as opções do sorteio, e as regiões abrindo uma de cada vez. Será que o seu time chega a Mestre? Jogue grátis, sem cadastro.',
  descriptionEn:
    'Every trainer with 6 Pokémon, no rerolls, and regions opening one at a time. Can your team become Master? Play for free, no sign-up.',
  imageAlt: 'Mestre Pokémon Hard: o seu time de 6 contra treinadores com 6 Pokémon — AdibDex',
  card: {
    kicker: 'Novo modo nos Jogos',
    name: 'Mestre Pokémon',
    badge: 'Hard',
    text: 'Todo treinador com 6 Pokémon. Sem trocar as opções. Zere uma região para abrir a próxima.',
    team: [6, 25, 94, 131, 143, 149],
    cta: 'adibdex.com/jogos',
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
