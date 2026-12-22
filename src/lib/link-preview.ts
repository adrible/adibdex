// What a shared adibdex.com link shows on WhatsApp, Discord, X and the like: the latest big
// feature, not the site's general description. Only the home page uses it; every other page keeps
// its own preview. Change it only when a big feature ships (not for fixes), then redraw the
// picture with `npm run preview:image` (scripts/generate-link-preview.mjs).
// Link previews do not run JavaScript and are read in Portuguese (the prerendered pages are), so
// the English text only shows when someone copies the link from the app in English.

export interface LinkPreview {
  /** The feature's own page (no trailing slash): its shared link also gets the picture. '/' when it has none. */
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
    /** Right side of the picture: a 6×6 battle (default), the Extras tools or the site open as an app. */
    panel?: 'battle' | 'extras' | 'app';
    /** Extras panel: team members that fainted, and catch chances to show (ball, chance). */
    fainted?: number[];
    balls?: [string, string][];
    /** App panel: home screen strips on the phone (name, Pokémon number of its sprite). */
    strips?: [string, number][];
  };
}

export const LINK_PREVIEW: LinkPreview = {
  page: '/',
  image: 'adibdex-1-0-0-app.png',
  title: 'AdibDex 1.0.0: a Pokédex agora também como app',
  titleEn: 'AdibDex 1.0.0: the Pokédex, now also as an app',
  description:
    'Coloque a AdibDex na tela de início e use em tela cheia: Pokédex completa, Team Builder, jogos diários, Randomizer, Nuzlocke Tracker e guias. Grátis, sem cadastro.',
  descriptionEn:
    'Put AdibDex on your home screen and use it full screen: complete Pokédex, Team Builder, daily games, Randomizer, Nuzlocke Tracker and guides. Free, no sign-up.',
  imageAlt:
    'AdibDex 1.0.0 aberta como app num celular, com Team Builder, Jogos diários, Randomizer, Extras e Guias',
  card: {
    kicker: 'Agora também como app',
    name: 'AdibDex',
    badge: '1.0.0',
    text: 'Pokédex, Team Builder, jogos diários e muito mais na tela de início do seu celular. Grátis, sem loja e sem cadastro.',
    team: [],
    cta: 'adibdex.com',
    panel: 'app',
    strips: [
      ['Team Builder', 25],
      ['Jogos diários', 132],
      ['Randomizer', 151],
      ['Extras', 133],
      ['Guias', 137],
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
