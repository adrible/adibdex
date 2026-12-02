import { localized } from '@/lib/language';
import { TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import { REGIONS, REGION_LABELS, type GameMon, type GamesIndex } from './data';
import { seededRandom } from './daily';

/*
 * Sudomon: a 3 × 3 grid; each cell needs a Pokémon that meets its row and its column.
 * Rarity is not based on what other players chose: it comes from how little known the
 * Pokémon is (fame) and how easy it is to forget that it meets the conditions (a secondary
 * type, a hidden ability, a regional form...).
 */

export type SudomonMode = 'normal' | 'hard';

export interface Condition {
  id: string;
  /** Conditions of the same kind never cross (two regions can't both hold). */
  kind: string;
  label: string;
  /** Short label for the share text and small screens. */
  short?: string;
  hard?: boolean;
  test: (mon: GameMon) => boolean;
  /** 0 (obvious) to 1 (easy to forget) for a Pokémon that meets the condition. */
  obscurity: (mon: GameMon) => number;
}

const typeLabel = (t: string) => TYPE_TRANSLATIONS[t] ?? t;

const COLORS: Record<string, [string, string]> = {
  black: ['Preto', 'Black'],
  blue: ['Azul', 'Blue'],
  brown: ['Marrom', 'Brown'],
  gray: ['Cinza', 'Gray'],
  green: ['Verde', 'Green'],
  pink: ['Rosa', 'Pink'],
  purple: ['Roxo', 'Purple'],
  red: ['Vermelho', 'Red'],
  white: ['Branco', 'White'],
  yellow: ['Amarelo', 'Yellow'],
};

const TYPES = [
  'normal',
  'fire',
  'water',
  'grass',
  'electric',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
];

const flag =
  (name: string): Condition['test'] =>
  (mon) =>
    mon.flags.includes(name);
const fixed = (value: number) => () => value;

export function buildConditions(data: GamesIndex): Condition[] {
  const list: Condition[] = [];
  for (const t of TYPES)
    list.push({
      id: `type:${t}`,
      kind: 'type',
      label: typeLabel(t),
      short: typeLabel(t),
      test: (m) => m.types.includes(t),
      // A secondary type is easier to forget than the main one.
      obscurity: (m) => (m.types[0] === t ? 0 : 0.3),
    });
  for (const r of REGIONS)
    list.push({
      id: `region:${r}`,
      kind: 'region',
      label: REGION_LABELS[r],
      short: REGION_LABELS[r],
      test: (m) => m.region === r,
      obscurity: (m) => (m.flags.includes('regional-form') ? 0.4 : 0),
    });
  list.push(
    {
      id: 'stage:single',
      kind: 'stage',
      label: localized('Não evolui', 'Does not evolve'),
      test: (m) => !m.evolves,
      obscurity: fixed(0.1),
    },
    {
      id: 'stage:first',
      kind: 'stage',
      label: localized('Básico que evolui', 'Basic that evolves'),
      test: (m) => m.stage === 1 && !m.final,
      obscurity: fixed(0.05),
    },
    {
      id: 'stage:final',
      kind: 'stage',
      label: localized('Evolução final', 'Final evolution'),
      test: (m) => m.final && m.stage > 1,
      obscurity: fixed(0.05),
    },
    {
      id: 'stage:middle',
      kind: 'stage',
      label: localized('Estágio do meio', 'Middle stage'),
      test: (m) => m.stage === 2 && !m.final,
      obscurity: fixed(0.15),
    },
    {
      id: 'flag:legendary',
      kind: 'legendary',
      label: localized('Lendário', 'Legendary'),
      test: flag('legendary'),
      obscurity: fixed(0.05),
    },
    {
      id: 'flag:mythical',
      kind: 'legendary',
      label: localized('Mítico', 'Mythical'),
      test: flag('mythical'),
      obscurity: fixed(0.1),
    },
    {
      id: 'flag:starter',
      kind: 'starter',
      label: localized('Inicial', 'Starter'),
      test: flag('starter'),
      obscurity: (m) => (m.stage === 2 ? 0.15 : 0),
    },
    {
      id: 'flag:regional-form',
      kind: 'form',
      label: localized('Forma regional', 'Regional form'),
      test: flag('regional-form'),
      obscurity: fixed(0.1),
    },
    {
      id: 'mega',
      kind: 'mega',
      label: localized('Mega', 'Mega'),
      test: (m) => m.mega,
      obscurity: (m) => (m.final ? 0.1 : 0.2),
    },
    {
      id: 'mono',
      kind: 'typing',
      label: localized('Tipo único', 'Single type'),
      test: (m) => m.types.length === 1,
      obscurity: fixed(0.1),
    },
    {
      id: 'dual',
      kind: 'typing',
      label: localized('Dois tipos', 'Two types'),
      test: (m) => m.types.length === 2,
      obscurity: fixed(0.05),
    },
    // Hard mode.
    {
      id: 'gmax',
      kind: 'mega',
      hard: true,
      label: localized('Gigantamax', 'Gigantamax'),
      test: (m) => m.gmax,
      obscurity: fixed(0.3),
    },
    {
      id: 'flag:pseudo',
      kind: 'legendary',
      hard: true,
      label: localized('Pseudolendário', 'Pseudo legendary'),
      test: flag('pseudo'),
      obscurity: fixed(0.2),
    },
    {
      id: 'flag:fossil',
      kind: 'legendary',
      hard: true,
      label: localized('Fóssil', 'Fossil'),
      test: flag('fossil'),
      obscurity: fixed(0.25),
    },
    {
      id: 'flag:ultra-beast',
      kind: 'legendary',
      hard: true,
      label: localized('Ultracriatura', 'Ultra Beast'),
      test: flag('ultra-beast'),
      obscurity: fixed(0.2),
    },
    {
      id: 'flag:paradox',
      kind: 'legendary',
      hard: true,
      label: localized('Paradoxo', 'Paradox'),
      test: flag('paradox'),
      obscurity: fixed(0.2),
    },
    {
      id: 'flag:baby',
      kind: 'legendary',
      hard: true,
      label: localized('Bebê', 'Baby'),
      test: flag('baby'),
      obscurity: fixed(0.25),
    },
    {
      id: 'bst:600',
      kind: 'bst',
      hard: true,
      label: localized('Atributos 600+', 'Stats 600+'),
      test: (m) => m.bst >= 600,
      obscurity: fixed(0.25),
    },
    {
      id: 'bst:low',
      kind: 'bst',
      hard: true,
      label: localized('Atributos até 300', 'Stats up to 300'),
      test: (m) => m.bst <= 300,
      obscurity: fixed(0.35),
    },
    {
      id: 'weight:heavy',
      kind: 'weight',
      hard: true,
      label: '100 kg+',
      test: (m) => m.weight >= 1000,
      obscurity: fixed(0.4),
    },
    {
      id: 'weight:light',
      kind: 'weight',
      hard: true,
      label: localized('Até 1 kg', 'Up to 1 kg'),
      test: (m) => m.weight <= 10,
      obscurity: fixed(0.45),
    },
    {
      id: 'height:tall',
      kind: 'height',
      hard: true,
      label: '2 m+',
      test: (m) => m.height >= 20,
      obscurity: fixed(0.4),
    },
    {
      id: 'height:small',
      kind: 'height',
      hard: true,
      label: localized('Até 30 cm', 'Up to 30 cm'),
      test: (m) => m.height <= 3,
      obscurity: fixed(0.45),
    },
  );
  for (const [color, label] of Object.entries(COLORS))
    list.push({
      id: `color:${color}`,
      kind: 'color',
      hard: true,
      label: localized(`Cor: ${label[0]}`, `Color: ${label[1]}`),
      short: localized(label[0], label[1]),
      test: (m) => m.color === color,
      obscurity: fixed(0.35),
    });
  // Abilities held by a fair number of Pokémon (hard mode). Hidden ones are rarer to recall.
  const holders = new Map<string, number>();
  for (const mon of data.pokemon)
    for (const a of new Set([...mon.abilities, mon.hidden].filter(Boolean) as string[]))
      holders.set(a, (holders.get(a) ?? 0) + 1);
  for (const [ability, count] of holders)
    if (count >= 10 && count <= 45)
      list.push({
        id: `ability:${ability}`,
        kind: 'ability',
        hard: true,
        label: data.abilities[ability] ?? ability,
        short: data.abilities[ability] ?? ability,
        test: (m) => m.abilities.includes(ability) || m.hidden === ability,
        obscurity: (m) => (m.hidden === ability && !m.abilities.includes(ability) ? 0.55 : 0.2),
      });
  return list;
}

export interface Puzzle {
  mode: SudomonMode;
  rows: Condition[];
  cols: Condition[];
}

/** Valid answers of a cell, rarest first. */
export function answers(pool: GameMon[], row: Condition, col: Condition) {
  return pool
    .filter((m) => row.test(m) && col.test(m))
    .sort((a, b) => rarity(b, row, col) - rarity(a, row, col));
}

/** 0 (everyone thinks of it) to 100 (almost nobody would). */
export function rarity(mon: GameMon, row: Condition, col: Condition) {
  const obscure = (row.obscurity(mon) + col.obscurity(mon)) / 2;
  return Math.round(100 * (0.7 * (1 - mon.fame / 100) + 0.3 * Math.min(1, obscure * 1.6)));
}

const LIMITS = {
  // Normal: every cell has several answers, at least one well known.
  normal: { min: 4, max: 80, known: 55 },
  // Hard: fewer answers per cell, and no need for a famous one.
  hard: { min: 2, max: 30, known: 0 },
};

/** The same seed always builds the same grid. */
export function buildPuzzle(data: GamesIndex, mode: SudomonMode, seed: string): Puzzle {
  const random = seededRandom(`sudomon:${seed}:${mode}`);
  const all = buildConditions(data);
  const pool = mode === 'normal' ? all.filter((c) => !c.hard) : all;
  const limits = LIMITS[mode];
  // Each kind gets the same chance, however many conditions it has (there are many abilities).
  const kindSize = new Map<string, number>();
  for (const c of pool) kindSize.set(c.kind, (kindSize.get(c.kind) ?? 0) + 1);
  const ordered = () =>
    pool
      .map((c) => ({ c, key: Math.pow(random(), kindSize.get(c.kind)!) }))
      .sort((a, b) => b.key - a.key)
      .map(({ c }) => c);
  const cache = new Map<string, GameMon[]>();
  const cell = (a: Condition, b: Condition) => {
    const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (!cache.has(key))
      cache.set(
        key,
        data.pokemon.filter((m) => a.test(m) && b.test(m)),
      );
    return cache.get(key)!;
  };
  const fits = (a: Condition, b: Condition) => {
    if (a.id === b.id || (a.kind === b.kind && a.kind !== 'type')) return false;
    const valid = cell(a, b);
    return (
      valid.length >= limits.min &&
      valid.length <= limits.max &&
      (!limits.known || valid.some((m) => m.fame >= limits.known))
    );
  };
  for (let attempt = 0; attempt < 3000; attempt++) {
    const rows: Condition[] = [];
    for (const c of ordered()) {
      if (rows.some((r) => r.id === c.id || (r.kind === c.kind && c.kind !== 'type'))) continue;
      rows.push(c);
      if (rows.length === 3) break;
    }
    const cols: Condition[] = [];
    for (const c of ordered()) {
      if (rows.some((r) => !fits(r, c))) continue;
      if (cols.some((k) => k.id === c.id || (k.kind === c.kind && c.kind !== 'type'))) continue;
      cols.push(c);
      if (cols.length === 3) break;
    }
    if (cols.length < 3) continue;
    const picked = [...rows, ...cols];
    if (picked.filter((c) => c.kind === 'type').length > 3) continue;
    if (mode === 'hard' && picked.filter((c) => c.hard).length < 3) continue;
    return { mode, rows, cols };
  }
  throw new Error('No Sudomon grid found for this seed.');
}

export const MAX_GUESSES = 9;

/** Rarity tier, for the colors of right answers (same cut-offs as the shared emoji grid). */
export const tier = (value: number) =>
  value >= 70 ? 'is-rare' : value >= 45 ? 'is-uncommon' : 'is-common';
