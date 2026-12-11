import type { FormatId, StatTuple, TbDex, TbPokemon, TbUsageEntry } from './data';

export const TEAM_SIZE = 6;
export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export interface TeamMember {
  species: string;
  item: string;
  ability: string;
  nature: string;
  moves: string[];
  /** Stat Points per stat (Champions: 66 total, 32 max each). */
  sp: StatTuple;
  /** Shown with its shiny sprite (looks only: it changes nothing in battle). */
  shiny?: boolean;
  /** Scarlet/Violet: the Tera Type ("Fire", "Stellar"); none means its first type. */
  tera?: string;
  /** Sword/Shield: Dynamaxes into its Gigantamax form. */
  gmax?: boolean;
}

export type TeamMode = 'competitive' | 'casual';

export interface Team {
  /** Competitive is Pokémon Champions; casual works for any game. */
  mode: TeamMode;
  format: FormatId;
  /** Version group for casual teams ("all" for any game). */
  game: string;
  members: TeamMember[];
}

/** Stat Alignment (natures): the stat raised by 10% and the one lowered by 10%. */
export const NATURES: Record<string, [StatKey | null, StatKey | null]> = {
  hardy: [null, null],
  lonely: ['atk', 'def'],
  brave: ['atk', 'spe'],
  adamant: ['atk', 'spa'],
  naughty: ['atk', 'spd'],
  bold: ['def', 'atk'],
  docile: [null, null],
  relaxed: ['def', 'spe'],
  impish: ['def', 'spa'],
  lax: ['def', 'spd'],
  timid: ['spe', 'atk'],
  hasty: ['spe', 'def'],
  serious: [null, null],
  jolly: ['spe', 'spa'],
  naive: ['spe', 'spd'],
  modest: ['spa', 'atk'],
  mild: ['spa', 'def'],
  quiet: ['spa', 'spe'],
  bashful: [null, null],
  rash: ['spa', 'spd'],
  calm: ['spd', 'atk'],
  gentle: ['spd', 'def'],
  sassy: ['spd', 'spe'],
  careful: ['spd', 'spa'],
  quirky: [null, null],
};

export const emptySp = (): StatTuple => [0, 0, 0, 0, 0, 0];
export const spTotal = (sp: StatTuple) => sp.reduce((sum, n) => sum + n, 0);

/** Pokémon Champions stats at level 50 with no IVs (Showdown mods/champions/scripts.ts). */
export function calcStats(base: StatTuple, sp: StatTuple, nature: string): StatTuple {
  const [plus, minus] = NATURES[nature] ?? [null, null];
  return STAT_KEYS.map((key, i) => {
    if (key === 'hp') return base[i] + sp[i] + 75;
    const stat = base[i] + sp[i] + 20;
    if (key === plus) return Math.trunc((stat * 110) / 100);
    if (key === minus) return Math.trunc((stat * 90) / 100);
    return stat;
  }) as StatTuple;
}

/** Clamp one stat change to the per-stat maximum and the remaining total. */
export function setSp(sp: StatTuple, index: number, value: number, total = 66, max = 32) {
  const next = [...sp] as StatTuple;
  const others = spTotal(sp) - sp[index];
  next[index] = Math.max(0, Math.min(max, total - others, Math.round(value) || 0));
  return next;
}

/** The form that actually battles: the Mega when it holds its own Mega Stone. */
export function battleForm(dex: TbDex, member: TeamMember): TbPokemon | undefined {
  return dex.megaFor(member.species, member.item) ?? dex.byId.get(member.species);
}

/** The Mega Evolutions a species can pick, each locked to its own Mega Stone. */
export function megasOf(dex: TbDex, species: string): TbPokemon[] {
  return dex.pokemon.filter((p) => p.mega && p.stone && p.base === species && dex.items[p.stone]);
}

/** Every type a Pokémon can Terastallize into: the 18 types and Stellar. */
export const teraTypes = (dex: TbDex) => [...dex.types, 'Stellar'];

/** The Tera Type it battles with: the chosen one, or its first type. */
export const teraType = (dex: TbDex, member: TeamMember) =>
  member.tera ?? battleForm(dex, member)?.types[0] ?? '';

/** Z-Crystals only go in the Z-Crystal list: a Pokémon sees the ones that work for it. */
export const isZCrystal = (dex: TbDex, item: string) => !!dex.mechanics?.zMoves?.[item];

/** The Z-Crystals a Pokémon can use: every type crystal, plus its own one. */
export function zCrystalsFor(dex: TbDex, species: string): string[] {
  return Object.entries(dex.mechanics?.zMoves ?? {})
    .filter(([id, z]) => dex.items[id] && (!z.users || z.users.includes(species)))
    .map(([id]) => id);
}

/** Each of its moves that the held Z-Crystal turns into a Z-Move: [move, Z-Move]. */
export function zMovesOf(dex: TbDex, member: TeamMember): [string, string][] {
  const crystal = dex.mechanics?.zMoves?.[member.item];
  if (!crystal) return [];
  return member.moves.flatMap((id): [string, string][] => {
    const move = dex.moves[id];
    if (!move) return [];
    if (crystal.from)
      return id === crystal.from && crystal.users?.includes(member.species)
        ? [[id, crystal.move]]
        : [];
    if (move.type !== crystal.type) return [];
    // Status moves stay themselves with an extra effect ("Z-Swords Dance").
    return [[id, move.category === 'Status' ? `Z-${move.name}` : crystal.move]];
  });
}

/** The Pokémon that can Gigantamax here, and its G-Max Move. */
export const gmaxOf = (dex: TbDex, species: string) => dex.mechanics?.gmax?.[species];

/** What a move becomes while Dynamaxed: its Max Move, or the G-Max Move of its type. */
export function maxMoveOf(dex: TbDex, member: TeamMember, id: string): string | undefined {
  const move = dex.moves[id];
  const table = dex.mechanics?.maxMoves;
  if (!move || !table) return undefined;
  if (move.category === 'Status') return table.Status;
  const gmax = member.gmax ? gmaxOf(dex, member.species) : undefined;
  return gmax && gmax.type === move.type ? gmax.move : table[move.type];
}

/** Mega Stones never go in the item list: picking a Mega form is what sets one. */
export const isMegaStone = (dex: TbDex, item: string) => !!dex.items[item]?.mega?.length;

export function newMember(pokemon: TbPokemon): TeamMember {
  return {
    species: pokemon.id,
    item: '',
    ability: pokemon.abilities[0] ?? '',
    nature: 'serious',
    moves: [],
    sp: emptySp(),
  };
}

const SPREAD = /^([A-Za-z]+):(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)$/;

/** Most common set on the ladder (aggregated numbers only), limited to legal options. */
export function popularMember(
  dex: TbDex,
  pokemon: TbPokemon,
  usage: TbUsageEntry | undefined,
  takenItems: Set<string> = new Set(),
): TeamMember {
  const member = newMember(pokemon);
  if (!usage) return member;
  member.ability =
    usage.abilities.find(([id]) => pokemon.abilities.includes(id))?.[0] ?? member.ability;
  member.item = usage.items.find(([id]) => dex.items[id] && !takenItems.has(id))?.[0] ?? '';
  member.moves = usage.moves
    .map(([id]) => id)
    .filter((id) => pokemon.moves.includes(id))
    .slice(0, 4);
  const spread = usage.spreads.map(([key]) => SPREAD.exec(key)).find(Boolean);
  if (spread) {
    const nature = spread[1].toLowerCase();
    const sp = spread.slice(2).map(Number) as StatTuple;
    if (NATURES[nature] && spTotal(sp) <= 66 && sp.every((n) => n <= 32)) {
      member.nature = nature;
      member.sp = sp;
    }
  }
  return member;
}

/** Member for a picked Pokémon; picking a Mega means its base form holding the stone. */
export function memberFromPick(
  dex: TbDex,
  pokemon: TbPokemon,
  usage: TbUsageEntry | undefined,
  takenItems: Set<string> = new Set(),
): TeamMember {
  const base = pokemon.mega && pokemon.base ? dex.byId.get(pokemon.base) : undefined;
  if (!base) return popularMember(dex, pokemon, usage, takenItems);
  const member = popularMember(dex, base, usage, takenItems);
  member.item = pokemon.stone ?? member.item;
  return member;
}
