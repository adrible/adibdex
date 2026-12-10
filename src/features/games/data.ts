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
  /** How it is reached from its pre-evolution (empty for a first stage). */
  evolvedBy: EvolutionMethod[];
  /** Its family splits somewhere (Eevee, Oddish, Slowpoke…). */
  branched: boolean;
  /** Roles ("legendary", "starter"…) and, for forms, "regional-form", "mega-form" (Megas and
   * Primal forms), "primal" and "gmax-form". */
  flags: string[];
  /** The species has a Mega Evolution / a Gigantamax form (false on the forms themselves). */
  mega: boolean;
  gmax: boolean;
  /** Decimeters and hectograms, like PokeAPI. */
  height: number;
  weight: number;
  bst: number;
  color: string | null;
  /** 0 = least known, 100 = most known (percentile). */
  fame: number;
  /** National Pokédex number of a form's species (set by indexGames). */
  dex?: number;
}

/** National Pokédex number: a form shares its species' number (Alolan Raichu: 26). */
export const dexNumber = (mon: GameMon) => mon.dex ?? mon.id;

export type EvolutionMethod = 'level' | 'stone' | 'trade' | 'friendship' | 'item' | 'other';

export interface GamesData {
  abilities: Record<string, string>;
  /** Species and regional forms. */
  pokemon: GameMon[];
  /** Mega Evolutions, Primal forms and Gigantamax, with their base Pokémon's region and roles. */
  forms?: GameMon[];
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
  /** Base species only (no forms). */
  species: GameMon[];
  /** Every answer of the grids: species, regional forms, Megas, Primal forms and Gigantamax. */
  grid: GameMon[];
  /** Mega Evolutions and Primal forms (Mestre Pokémon offers them). */
  megaForms: GameMon[];
}

export function indexGames(data: GamesData): GamesIndex {
  const forms = data.forms ?? [];
  const species = data.pokemon.filter((p) => !p.flags.includes('regional-form'));
  const numbers = new Map(species.map((p) => [p.label, p.id]));
  const pokemon = data.pokemon.map((p) =>
    p.flags.includes('regional-form') ? { ...p, dex: numbers.get(p.label) } : p,
  );
  // Megas, Primal forms and Gigantamax share their species' number too ("charizard-mega-x").
  const byLength = [...species].sort((a, b) => b.name.length - a.name.length);
  const withDex = forms.map((f) => ({
    ...f,
    dex: (
      byLength.find((s) => f.name.startsWith(`${s.name}-`)) ??
      // "toxtricity-low-key-gmax" belongs to "toxtricity-amped", the species' default form.
      species.find((s) => s.name.split('-')[0] === f.name.split('-')[0])
    )?.id,
  }));
  const grid = [...pokemon, ...withDex];
  return {
    ...data,
    pokemon,
    byId: new Map(grid.map((p) => [p.id, p])),
    grid,
    forms: withDex,
    megaForms: withDex.filter((m) => m.flags.includes('mega-form')),
    species,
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
  mon.flags.includes('gmax-form')
    ? localized(mon.label.replace(/^Gigantamax (\S+)/, '$1 Gigantamax'), mon.label)
    : mon.flags.includes('mega-form')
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
