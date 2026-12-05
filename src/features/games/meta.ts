import { Grid3x3, HelpCircle, Search, Swords, Trophy, Users, type LucideIcon } from 'lucide-react';

export type GameId = 'sudomon' | 'pokrillion' | 'quem-e' | 'dailymon' | 'mestre' | 'tic-poke-toe';

/** Each game's icon and accent color (HSL triplet), shared by the hub and the game pages. */
export const GAME_META: Record<
  GameId,
  { icon: LucideIcon; accent: string; sticker?: string; silhouette?: boolean }
> = {
  // A map, for a grid of crossings.
  sudomon: {
    icon: Grid3x3,
    accent: '174 60% 34%',
    sticker: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/town-map.png',
  },
  'quem-e': {
    icon: HelpCircle,
    accent: '38 90% 46%',
    // Pikachu's silhouette, as in the anime segment.
    sticker: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
    silhouette: true,
  },
  // A Scope Lens: each clue brings the secret Pokémon into focus.
  dailymon: {
    icon: Search,
    accent: '330 65% 48%',
    sticker:
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/scope-lens.png',
  },
  // A Rare Candy: the rare answers are the sweet ones.
  pokrillion: {
    icon: Trophy,
    accent: '275 55% 50%',
    sticker:
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/rare-candy.png',
  },
  mestre: {
    icon: Swords,
    accent: '0 70% 48%',
    sticker:
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/master-ball.png',
  },
  'tic-poke-toe': {
    icon: Users,
    accent: '212 70% 46%',
    sticker: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png',
  },
};
