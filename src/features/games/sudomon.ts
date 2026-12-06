import { localized } from '@/lib/language';
import { TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import {
  REGIONS,
  REGION_LABELS,
  type EvolutionMethod,
  type GameMon,
  type GamesIndex,
} from './data';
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
  /** The whole rule in a sentence, for hints and the chosen square. */
  description: string;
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

const fixed = (value: number) => () => value;

const has = (name: string) => (mon: GameMon) => mon.flags.includes(name);
const evolvedBy = (method: EvolutionMethod) => (mon: GameMon) => mon.evolvedBy.includes(method);
const isMega = (mon: GameMon) => mon.flags.includes('mega-form') && !mon.flags.includes('primal');
/** A Mega or Gigantamax answer is a little harder to recall than its base Pokémon. */
const formBonus = (mon: GameMon) =>
  mon.flags.includes('mega-form') || mon.flags.includes('gmax-form') ? 0.15 : 0;

const special = (
  id: string,
  pt: [string, string],
  en: [string, string],
  test: Condition['test'],
  obscurity: number,
  extra: Partial<Condition> = {},
): Condition => ({
  id: `flag:${id}`,
  kind: 'legendary',
  label: localized(pt[0], en[0]),
  description: localized(pt[1], en[1]),
  test,
  obscurity: fixed(obscurity),
  ...extra,
});

export function buildConditions(data: GamesIndex): Condition[] {
  const list: Condition[] = [];
  for (const t of TYPES)
    list.push({
      id: `type:${t}`,
      kind: 'type',
      label: typeLabel(t),
      short: typeLabel(t),
      description: localized(`Tem o tipo ${typeLabel(t)}`, `Has the ${typeLabel(t)} type`),
      test: (m) => m.types.includes(t),
      // A secondary type is easier to forget than the main one.
      obscurity: (m) => (m.types[0] === t ? 0 : 0.3) + formBonus(m),
    });
  for (const r of REGIONS)
    list.push({
      id: `region:${r}`,
      kind: 'region',
      label: REGION_LABELS[r],
      short: REGION_LABELS[r],
      description: localized(
        `É de ${REGION_LABELS[r]} (formas regionais contam na região da forma)`,
        `Comes from ${REGION_LABELS[r]} (regional forms count in their form's region)`,
      ),
      test: (m) => m.region === r,
      obscurity: (m) => (m.flags.includes('regional-form') ? 0.4 : 0) + formBonus(m),
    });
  list.push(
    {
      id: 'stage:single',
      kind: 'stage',
      label: localized('Não evolui', 'Does not evolve'),
      description: localized(
        'Não evolui nem vem de outro Pokémon',
        'Neither evolves nor comes from another Pokémon',
      ),
      test: (m) => !m.evolves,
      obscurity: fixed(0.1),
    },
    {
      id: 'stage:first',
      kind: 'stage',
      label: localized('Básico que evolui', 'Basic that evolves'),
      description: localized(
        'Primeiro estágio de uma família que evolui',
        'First stage of a family that evolves',
      ),
      test: (m) => m.stage === 1 && !m.final,
      obscurity: fixed(0.05),
    },
    {
      id: 'stage:final',
      kind: 'stage',
      label: localized('Evolução final', 'Final evolution'),
      description: localized(
        'Último estágio de uma família que evolui',
        'Last stage of a family that evolves',
      ),
      test: (m) => m.final && m.stage > 1,
      obscurity: fixed(0.05),
    },
    {
      id: 'stage:middle',
      kind: 'stage',
      label: localized('Estágio do meio', 'Middle stage'),
      description: localized(
        'Já evoluiu uma vez e ainda evolui de novo',
        'Has evolved once and still evolves again',
      ),
      test: (m) => m.stage === 2 && !m.final,
      obscurity: fixed(0.15),
    },
    {
      id: 'stage:nfe',
      kind: 'stage',
      label: localized('Ainda evolui', 'Not fully evolved'),
      description: localized(
        'Ainda pode evoluir (não é o último estágio)',
        'Can still evolve (not the last stage)',
      ),
      test: (m) => !m.final,
      obscurity: fixed(0.05),
    },
    {
      id: 'evo:stone',
      kind: 'evolution',
      label: localized('Evoluiu por pedra', 'Evolved by stone'),
      description: localized(
        'Chega a esse estágio com uma pedra evolutiva (Pedra do Fogo, da Lua…)',
        'Reached with an evolution stone (Fire Stone, Moon Stone…)',
      ),
      test: evolvedBy('stone'),
      obscurity: fixed(0.2),
    },
    {
      id: 'evo:trade',
      kind: 'evolution',
      label: localized('Evoluiu por troca', 'Evolved by trade'),
      description: localized(
        'Chega a esse estágio ao ser trocado (com ou sem item)',
        'Reached by being traded (with or without an item)',
      ),
      test: evolvedBy('trade'),
      obscurity: fixed(0.2),
    },
    {
      id: 'evo:friendship',
      kind: 'evolution',
      label: localized('Evoluiu por amizade', 'Evolved by friendship'),
      description: localized(
        'Chega a esse estágio com amizade alta',
        'Reached with high friendship',
      ),
      test: evolvedBy('friendship'),
      obscurity: fixed(0.25),
    },
    special(
      'legendary',
      ['Lendário', 'Pokémon lendário'],
      ['Legendary', 'Legendary Pokémon'],
      has('legendary'),
      0.05,
    ),
    special(
      'mythical',
      ['Mítico', 'Pokémon mítico'],
      ['Mythical', 'Mythical Pokémon'],
      has('mythical'),
      0.1,
    ),
    {
      id: 'flag:starter',
      kind: 'starter',
      label: localized('Inicial', 'Starter'),
      description: localized(
        'Inicial de uma região ou uma das suas evoluções',
        "A region's starter or one of its evolutions",
      ),
      test: has('starter'),
      obscurity: (m) => (m.stage === 2 ? 0.15 : 0),
    },
    {
      id: 'flag:regional-form',
      kind: 'form',
      label: localized('Forma regional', 'Regional form'),
      description: localized(
        'Forma regional (de Alola, Galar, Hisui ou Paldea)',
        'Regional form (Alolan, Galarian, Hisuian or Paldean)',
      ),
      test: has('regional-form'),
      obscurity: fixed(0.1),
    },
    {
      id: 'mega',
      kind: 'form',
      label: localized('Mega Evolução', 'Mega Evolution'),
      description: localized(
        'Uma Mega Evolução (Mega Charizard X…); formas Primais não contam',
        'A Mega Evolution (Mega Charizard X…); Primal forms do not count',
      ),
      test: isMega,
      obscurity: fixed(0.2),
    },
    {
      id: 'mono',
      kind: 'typing',
      label: localized('Tipo único', 'Single type'),
      description: localized('Tem um tipo só', 'Has a single type'),
      test: (m) => m.types.length === 1,
      obscurity: fixed(0.1),
    },
    {
      id: 'dual',
      kind: 'typing',
      label: localized('Dois tipos', 'Two types'),
      description: localized('Tem dois tipos', 'Has two types'),
      test: (m) => m.types.length === 2,
      obscurity: fixed(0.05),
    },
    // Hard mode.
    {
      id: 'gmax',
      kind: 'form',
      hard: true,
      label: localized('Gigantamax', 'Gigantamax'),
      description: localized(
        'Uma forma Gigantamax (Charizard Gigantamax…)',
        'A Gigantamax form (Gigantamax Charizard…)',
      ),
      test: has('gmax-form'),
      obscurity: fixed(0.3),
    },
    {
      id: 'evo:item',
      kind: 'evolution',
      hard: true,
      label: localized('Evoluiu com item', 'Evolved by item'),
      description: localized(
        'Chega a esse estágio com um item que não é pedra (segurando ou usando)',
        'Reached with an item other than a stone (held or used)',
      ),
      test: evolvedBy('item'),
      obscurity: fixed(0.35),
    },
    {
      id: 'evo:branched',
      kind: 'evolution',
      hard: true,
      label: localized('Evolução ramificada', 'Branched evolution'),
      description: localized(
        'A família se divide em mais de um caminho (Eevee, Oddish…)',
        'The family splits into more than one path (Eevee, Oddish…)',
      ),
      test: (m) => m.branched,
      obscurity: fixed(0.3),
    },
    special(
      'pseudo',
      ['Pseudolendário', 'Família com atributos 600 que não é lendária (Dragonite, Garchomp…)'],
      ['Pseudo legendary', 'Non-legendary family with 600 stats (Dragonite, Garchomp…)'],
      has('pseudo'),
      0.2,
      { hard: true },
    ),
    special(
      'fossil',
      ['Fóssil', 'Revivido de um fóssil, ou sua evolução'],
      ['Fossil', 'Revived from a fossil, or its evolution'],
      has('fossil'),
      0.25,
      { hard: true },
    ),
    special(
      'ultra-beast',
      ['Ultracriatura', 'Uma das Ultracriaturas'],
      ['Ultra Beast', 'One of the Ultra Beasts'],
      has('ultra-beast'),
      0.2,
      { hard: true },
    ),
    special(
      'paradox',
      ['Paradoxo', 'Pokémon Paradoxo (do passado ou do futuro)'],
      ['Paradox', 'Paradox Pokémon (ancient or future)'],
      has('paradox'),
      0.2,
      { hard: true },
    ),
    special(
      'baby',
      ['Bebê', 'Pokémon bebê (como Pichu)'],
      ['Baby', 'Baby Pokémon (like Pichu)'],
      has('baby'),
      0.25,
      { hard: true },
    ),
    {
      id: 'bst:600',
      kind: 'bst',
      hard: true,
      label: localized('Atributos 600+', 'Stats 600+'),
      description: localized(
        'Soma dos atributos base de 600 ou mais',
        'Base stat total of 600 or more',
      ),
      test: (m) => m.bst >= 600,
      obscurity: fixed(0.25),
    },
    {
      id: 'bst:low',
      kind: 'bst',
      hard: true,
      label: localized('Atributos até 300', 'Stats up to 300'),
      description: localized(
        'Soma dos atributos base de até 300',
        'Base stat total of 300 or less',
      ),
      test: (m) => m.bst <= 300,
      obscurity: fixed(0.35),
    },
    {
      id: 'weight:heavy',
      kind: 'weight',
      hard: true,
      label: '100 kg+',
      description: localized('Pesa 100 kg ou mais', 'Weighs 100 kg or more'),
      test: (m) => m.weight >= 1000,
      obscurity: fixed(0.4),
    },
    {
      id: 'weight:light',
      kind: 'weight',
      hard: true,
      label: localized('Até 1 kg', 'Up to 1 kg'),
      description: localized('Pesa até 1 kg', 'Weighs 1 kg or less'),
      test: (m) => m.weight <= 10,
      obscurity: fixed(0.45),
    },
    {
      id: 'height:tall',
      kind: 'height',
      hard: true,
      label: '2 m+',
      description: localized('Mede 2 m ou mais', 'Is 2 m tall or more'),
      test: (m) => m.height >= 20,
      obscurity: fixed(0.4),
    },
    {
      id: 'height:small',
      kind: 'height',
      hard: true,
      label: localized('Até 30 cm', 'Up to 30 cm'),
      description: localized('Mede até 30 cm', 'Is 30 cm tall or less'),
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
      description: localized(
        `A cor da Pokédex é ${label[0].toLowerCase()}`,
        `Its Pokédex color is ${label[1].toLowerCase()}`,
      ),
      test: (m) => m.color === color,
      obscurity: fixed(0.35),
    });
  // Abilities held by a fair number of Pokémon (hard mode). Hidden ones are rarer to recall.
  const holders = new Map<string, number>();
  for (const mon of data.pokemon)
    for (const a of new Set([...mon.abilities, mon.hidden].filter(Boolean) as string[]))
      holders.set(a, (holders.get(a) ?? 0) + 1);
  for (const [ability, count] of holders)
    if (count >= 10 && count <= 45) {
      const name = data.abilities[ability] ?? ability;
      list.push({
        id: `ability:${ability}`,
        kind: 'ability',
        hard: true,
        label: name,
        short: name,
        description: localized(
          `Pode ter a habilidade ${name} (oculta também vale)`,
          `Can have the ${name} ability (hidden counts too)`,
        ),
        test: (m) => m.abilities.includes(ability) || m.hidden === ability,
        obscurity: (m) => (m.hidden === ability && !m.abilities.includes(ability) ? 0.55 : 0.2),
      });
    }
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
        data.grid.filter((m) => a.test(m) && b.test(m)),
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
