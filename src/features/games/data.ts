import { useQuery } from '@tanstack/react-query';
import { normalizeSearch } from '@/features/catalog/search';
import { localized } from '@/lib/language';

/** One species or regional form, from public/data/games/pokemon.json (generated). */
export interface GameMon {
  id: number;
  /** PokeAPI identifier ("mr-mime", "raichu-alola"). */
  name: string;
  /** Species name as players know it ("Mr. Mime"). */
  label: string;
  types: string[];
  abilities: string[];
  hidden: string | null;
  region: Region;
  generation: number;
  /** 1 = first stage, 2 = evolved once, 3 = evolved twice. */
  stage: number;
  final: boolean;
  evolves: boolean;
  flags: string[];
  mega: boolean;
  gmax: boolean;
  /** Decimeters and hectograms, like PokeAPI. */
  height: number;
  weight: number;
  bst: number;
  color: string | null;
  /** 0 = least known, 100 = most known (percentile). */
  fame: number;
}

/** A Mega Evolution (or Primal form): only Mestre Pokémon offers them. */
export interface MegaForm {
  id: number;
  baseId: number;
  label: string;
  types: string[];
  bst: number;
}

export interface GamesData {
  abilities: Record<string, string>;
  pokemon: GameMon[];
  megas?: MegaForm[];
}

export type Region =
  | 'kanto'
  | 'johto'
  | 'hoenn'
  | 'sinnoh'
  | 'unova'
  | 'kalos'
  | 'alola'
  | 'galar'
  | 'hisui'
  | 'paldea';

export const REGIONS: Region[] = [
  'kanto',
  'johto',
  'hoenn',
  'sinnoh',
  'unova',
  'kalos',
  'alola',
  'galar',
  'hisui',
  'paldea',
];

export const REGION_LABELS: Record<Region, string> = {
  kanto: 'Kanto',
  johto: 'Johto',
  hoenn: 'Hoenn',
  sinnoh: 'Sinnoh',
  unova: localized('Unova', 'Unova'),
  kalos: 'Kalos',
  alola: 'Alola',
  galar: 'Galar',
  hisui: 'Hisui',
  paldea: 'Paldea',
};

export interface GamesIndex extends GamesData {
  byId: Map<number, GameMon>;
  /** Base species only (no regional forms). */
  species: GameMon[];
  /** Mega Evolutions and Primal forms, built on their base Pokémon. */
  megaForms: GameMon[];
}

export function indexGames(data: GamesData): GamesIndex {
  const byId = new Map(data.pokemon.map((p) => [p.id, p]));
  // Megas look like their base Pokémon (region, generation, fame) with their own types and
  // stats; they are only in byId and megaForms, never in the grids' pools.
  const megaForms: GameMon[] = [];
  for (const mega of data.megas ?? []) {
    const base = byId.get(mega.baseId);
    if (!base) continue;
    megaForms.push({
      ...base,
      id: mega.id,
      name: `${base.name}-mega`,
      label: mega.label,
      types: mega.types,
      bst: mega.bst,
      final: true,
      evolves: false,
      flags: [...base.flags, 'mega-form'],
    });
  }
  for (const mega of megaForms) byId.set(mega.id, mega);
  return {
    ...data,
    byId,
    megaForms,
    species: data.pokemon.filter((p) => !p.flags.includes('regional-form')),
  };
}

export function useGamesData() {
  return useQuery({
    queryKey: ['games', 'pokemon'],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.BASE_URL}data/games/pokemon.json`);
      if (!response.ok) throw new Error(`games: HTTP ${response.status}`);
      return indexGames((await response.json()) as GamesData);
    },
    staleTime: Infinity,
  });
}

/** "Mr. Mime"; regional forms like the Pokédex: "Raichu de Alola" / "Alola Raichu". */
export const monName = (mon: GameMon) =>
  mon.flags.includes('mega-form')
    ? mon.label
    : mon.flags.includes('regional-form')
      ? localized(
          `${mon.label} de ${REGION_LABELS[mon.region]}`,
          `${REGION_LABELS[mon.region]} ${mon.label}`,
        )
      : mon.label;

const searchKey = (text: string) => normalizeSearch(text).replace(/[^a-z0-9 ]/g, '');

export const spriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
export const shinySpriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${id}.png`;
export const artworkUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

/** Names that start with the query first, then names that contain it. */
export function searchMons(pool: GameMon[], query: string, limit = 8) {
  const q = searchKey(query);
  if (!q) return [];
  const starts: GameMon[] = [];
  const contains: GameMon[] = [];
  for (const mon of pool) {
    const names = [searchKey(monName(mon)), normalizeSearch(mon.name)];
    if (names.some((name) => name.startsWith(q))) starts.push(mon);
    else if (names.some((name) => name.includes(q))) contains.push(mon);
  }
  return [...starts, ...contains].slice(0, limit);
}
