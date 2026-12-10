import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import { canLearn, type TbDex, type TbMove, type TbPokemon, type TbUsage } from './data';
import { effectiveness, offensiveCoverage } from './analysis';
import { battleForm, memberFromPick, type Team, type TeamMember } from './team';

/*
 * Casual recommendations: no ladder data exists for the regular games, so moves and items
 * are picked from the Pokémon's own stats, types and the team's open coverage.
 */

export type Reason = [string, string];
export interface MoveTip {
  id: string;
  reasons: Reason[];
}
export interface ItemTip {
  id: string;
  reason: Reason;
}

/** Moves with a heavy drawback that a simple "strongest move" pick should skip. */
const AVOID = new Set([
  'hyperbeam',
  'blastburn',
  'hydrocannon',
  'frenzyplant',
  'rockwrecker',
  'roaroftime',
  'prismaticlaser',
  'eternabeam',
  'gigaimpact',
  'explosion',
  'selfdestruct',
  'mistyexplosion',
  'finalgambit',
  'memento',
  'solarbeam',
  'solarblade',
  'skyattack',
  'razorwind',
  'skullbash',
  'focuspunch',
  'futuresight',
  'doomdesire',
  'dreameater',
  'lastresort',
  'belch',
  'synchronoise',
  'steelbeam',
  'mindblown',
  'chloroblast',
  'shelltrap',
  'beakblast',
  'meteorbeam',
  'electroshot',
  'struggle',
]);

export const TYPE_ITEMS: Record<string, string> = {
  Normal: 'silkscarf',
  Fire: 'charcoal',
  Water: 'mysticwater',
  Grass: 'miracleseed',
  Electric: 'magnet',
  Ice: 'nevermeltice',
  Fighting: 'blackbelt',
  Poison: 'poisonbarb',
  Ground: 'softsand',
  Flying: 'sharpbeak',
  Psychic: 'twistedspoon',
  Bug: 'silverpowder',
  Rock: 'hardstone',
  Ghost: 'spelltag',
  Dragon: 'dragonfang',
  Dark: 'blackglasses',
  Steel: 'metalcoat',
  Fairy: 'fairyfeather',
};

const usable = (move: TbMove | undefined): move is TbMove =>
  !!move && move.category !== 'Status' && move.power > 0;

function strength(pokemon: TbPokemon, move: TbMove) {
  const [, atk, , spa] = pokemon.stats;
  const physical = atk >= spa;
  const fits = (move.category === 'Physical') === physical;
  const stab = pokemon.types.includes(move.type) ? 1.5 : 1;
  const accuracy = move.accuracy ? move.accuracy / 100 : 1;
  return move.power * accuracy * stab * (fits ? 1 : 0.6);
}

/** Best attacking moves: strongest of each own type, then types the team can't hit yet. */
export function suggestMoves(dex: TbDex, team: Team, index: number, limit = 4): MoveTip[] {
  const member = team.members[index];
  const pokemon = member && battleForm(dex, member);
  if (!pokemon) return [];
  const options = [...pokemon.moves, ...Object.keys(pokemon.prevoMoves ?? {})]
    .filter((id) => !AVOID.has(id) && !member.moves.includes(id))
    .map((id) => [id, dex.moves[id]] as const)
    .filter((entry): entry is readonly [string, TbMove] => usable(entry[1]));
  const best = (type: string) =>
    options
      .filter(([, move]) => move.type === type)
      .sort((a, b) => strength(pokemon, b[1]) - strength(pokemon, a[1]))[0];

  const tips: MoveTip[] = [];
  const known = new Set(member.moves.map((id) => dex.moves[id]?.type));
  for (const type of pokemon.types) {
    const pick = best(type);
    if (pick && !known.has(type))
      tips.push({
        id: pick[0],
        reasons: [['Golpe do mesmo tipo (STAB)', 'Same-type move (STAB)']],
      });
  }

  // Coverage the team still lacks, counted without this member's current moves too.
  const uncovered = offensiveCoverage(dex, team)
    .filter((row) => !row.by.length)
    .map((row) => row.type);
  const coverage = new Map<string, { id: string; score: number; hits: string[] }>();
  for (const [id, move] of options) {
    if (tips.some((tip) => tip.id === id)) continue;
    const hits = uncovered.filter((defense) => effectiveness(dex, move.type, [defense]) > 1);
    if (!hits.length) continue;
    const score = hits.length * 40 + strength(pokemon, move);
    const current = coverage.get(move.type);
    if (!current || score > current.score) coverage.set(move.type, { id, score, hits });
  }
  const label = (types: string[], lang: 0 | 1) =>
    types.map((t) => (lang ? t : (TYPE_TRANSLATIONS[t.toLowerCase()] ?? t))).join(', ');
  for (const { id, hits } of [...coverage.values()].sort((a, b) => b.score - a.score)) {
    tips.push({ id, reasons: [[`Cobre ${label(hits, 0)}`, `Covers ${label(hits, 1)}`]] });
  }
  // Never run out: strong attacks of other types, then useful status moves.
  tips.splice(limit);
  const suggested = new Set([...tips.map((tip) => tip.id), ...member.moves]);
  const types = new Set([...known, ...tips.map((tip) => dex.moves[tip.id].type)]);
  for (const [id, move] of [...options].sort(
    (a, b) => strength(pokemon, b[1]) - strength(pokemon, a[1]),
  )) {
    if (tips.length >= limit) break;
    if (suggested.has(id) || types.has(move.type)) continue;
    tips.push({ id, reasons: [['Dano alto', 'High damage']] });
    suggested.add(id);
    types.add(move.type);
  }
  const physical = pokemon.stats[1] >= pokemon.stats[3];
  for (const [ids, reason] of STATUS_TIPS(physical)) {
    if (tips.length >= limit + 2) break;
    const id = ids.find((candidate) => canLearn(pokemon, candidate) && !suggested.has(candidate));
    if (!id) continue;
    if (ids.some((candidate) => member.moves.includes(candidate))) continue;
    tips.push({ id, reasons: [reason] });
    suggested.add(id);
  }
  for (const tip of tips) {
    const from = pokemon.prevoMoves?.[tip.id];
    if (from) tip.reasons.push([`Aprendido como ${from}`, `Learned as ${from}`]);
  }
  return tips.slice(0, limit + 2);
}

/** Status moves worth having, best option of each group first. */
const STATUS_TIPS = (physical: boolean): [string[], Reason][] => [
  [
    physical
      ? ['swordsdance', 'dragondance', 'bulkup', 'shellsmash', 'howl']
      : ['nastyplot', 'calmmind', 'quiverdance', 'shellsmash', 'growth'],
    physical
      ? ['Aumenta o Ataque', 'Raises Attack']
      : ['Aumenta o Ataque Especial', 'Raises Sp. Atk'],
  ],
  [
    [
      'recover',
      'roost',
      'slackoff',
      'softboiled',
      'milkdrink',
      'synthesis',
      'moonlight',
      'morningsun',
      'shoreup',
      'rest',
    ],
    ['Recupera PS', 'Restores HP'],
  ],
  [
    ['willowisp', 'thunderwave', 'toxic', 'spore', 'sleeppowder', 'yawn'],
    ['Causa um status', 'Inflicts a status'],
  ],
  [
    ['protect', 'detect', 'substitute'],
    ['Ganha tempo', 'Buys time'],
  ],
];

function mainAttackType(dex: TbDex, member: TeamMember, pokemon: TbPokemon) {
  const counts = new Map<string, number>();
  for (const move of member.moves.map((id) => dex.moves[id]).filter(usable))
    counts.set(move.type, (counts.get(move.type) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? pokemon.types[0];
}

const Z_CRYSTALS: Record<string, string> = {
  Normal: 'normaliumz',
  Fire: 'firiumz',
  Water: 'wateriumz',
  Grass: 'grassiumz',
  Electric: 'electriumz',
  Ice: 'iciumz',
  Fighting: 'fightiniumz',
  Poison: 'poisoniumz',
  Ground: 'groundiumz',
  Flying: 'flyiniumz',
  Psychic: 'psychiumz',
  Bug: 'buginiumz',
  Rock: 'rockiumz',
  Ghost: 'ghostiumz',
  Dragon: 'dragoniumz',
  Dark: 'darkiniumz',
  Steel: 'steeliumz',
  Fairy: 'fairiumz',
};

/** A few held items that fit the Pokémon's stats and moves, if the game has them. */
export function suggestItems(dex: TbDex, member: TeamMember, limit = 3): ItemTip[] {
  const pokemon = battleForm(dex, member);
  if (!pokemon) return [];
  const [hp, atk, def, spa, spd, spe] = pokemon.stats;
  const attack = Math.max(atk, spa);
  const physical = atk >= spa;
  const bulk = hp + def + spd;
  const attacks = member.moves.map((id) => dex.moves[id]).filter(usable);
  const allAttacks = member.moves.length === 4 && attacks.length === 4;
  const tips: ItemTip[] = [];
  const add = (id: string, reason: Reason) => {
    if (dex.items[id] && id !== member.item && !tips.some((tip) => tip.id === id))
      tips.push({ id, reason });
  };

  if (attack >= 100 && allAttacks) {
    if (spe >= 75 && spe <= 105)
      add('choicescarf', ['Mais velocidade para quem só ataca', 'More Speed for a pure attacker']);
    add(physical ? 'choiceband' : 'choicespecs', [
      'Muito mais dano, preso a um golpe',
      'Much more damage, locked into one move',
    ]);
  }
  // Sun/Moon and Ultra Sun/Ultra Moon: a Z-Crystal of its main attacking type.
  const zType = mainAttackType(dex, member, pokemon);
  if (attack >= 90 && Z_CRYSTALS[zType])
    add(Z_CRYSTALS[zType], [
      `Golpe Z de ${TYPE_TRANSLATIONS[zType.toLowerCase()] ?? zType}, uma vez por batalha`,
      `${zType} Z-Move, once per battle`,
    ]);
  if (attack >= 95) add('lifeorb', ['Mais dano em todos os golpes', 'More damage on every move']);
  if (bulk >= 270 || hp >= 100)
    add('leftovers', ['Recupera PS a cada turno', 'Restores HP every turn']);
  if (spd >= 90 && allAttacks)
    add('assaultvest', ['Mais Defesa Especial para quem só ataca', 'More Sp. Def for an attacker']);
  if (bulk < 210 && spe >= 90)
    add('focussash', ['Aguenta um golpe que nocautearia', 'Survives one knockout hit']);
  // The type item for the most used attacking type among its moves (or its first type).
  const mainType = zType;
  if (TYPE_ITEMS[mainType])
    add(TYPE_ITEMS[mainType], [
      `Fortalece golpes de ${TYPE_TRANSLATIONS[mainType.toLowerCase()] ?? mainType}`,
      `Boosts ${mainType} moves`,
    ]);
  add('sitrusberry', ['Recupera PS quando fica fraco', 'Restores HP when low']);
  return tips.slice(0, limit);
}

export interface SpreadTip {
  nature: string;
  sp: [number, number, number, number, number, number];
  label: Reason;
  share?: number;
}

const SPREAD_KEY = /^([A-Za-z]+):(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)$/;

/** How a Pokémon fights, from its base stats: attacker or wall, physical or special, fast. */
export function statProfile(pokemon: TbPokemon) {
  const [hp, atk, def, spa, spd, spe] = pokemon.stats;
  const physical = atk >= spa;
  const attack = Math.max(atk, spa);
  const bulk = (hp + def + spd) / 3;
  return { physical, attacker: attack >= bulk * 0.95 || attack >= 110, fast: spe >= 80, spe };
}

/** Keeps the attacking stat it uses and shores up the weaker defense. */
function bulkyNature(pokemon: TbPokemon) {
  const { physical } = statProfile(pokemon);
  const plusDef = pokemon.stats[2] <= pokemon.stats[4];
  return physical ? (plusDef ? 'impish' : 'careful') : plusDef ? 'bold' : 'calm';
}

/** Nature for the Pokémon's role: raise attack or Speed, lower the attacking stat it skips. */
export function suggestNature(pokemon: TbPokemon) {
  const { physical, attacker, fast } = statProfile(pokemon);
  if (!attacker) return bulkyNature(pokemon);
  return physical ? (fast ? 'jolly' : 'adamant') : fast ? 'timid' : 'modest';
}

/**
 * Stat Point spreads for Pokémon Champions: the most used on the ladder first (aggregated
 * numbers), then simple ones from the base stats.
 */
export function suggestSpreads(
  pokemon: TbPokemon,
  usage: [string, number][] | undefined,
  doubles: boolean,
  limit = 4,
): SpreadTip[] {
  const tips: SpreadTip[] = [];
  const seen = new Set<string>();
  const push = (tip: SpreadTip) => {
    const key = `${tip.nature}|${tip.sp.join('.')}`;
    if (seen.has(key) || tips.length >= limit) return;
    seen.add(key);
    tips.push(tip);
  };
  for (const [key, share] of usage ?? []) {
    const match = SPREAD_KEY.exec(key);
    if (!match) continue;
    const sp = match.slice(2).map(Number) as SpreadTip['sp'];
    if (sp.some((n) => n > 32) || sp.reduce((a, b) => a + b, 0) > 66) continue;
    push({
      nature: match[1].toLowerCase(),
      sp,
      share,
      label: ['Mais usada no ladder', 'Most used on the ladder'],
    });
    if (tips.length >= 2) break;
  }
  const { physical, attacker, spe } = statProfile(pokemon);
  const a = physical ? 1 : 3;
  if (attacker) {
    const sp: SpreadTip['sp'] = [2, 0, 0, 0, 0, 32];
    sp[a] = 32;
    push({
      nature: suggestNature(pokemon),
      sp,
      label: ['Ataque e Velocidade no máximo', 'Max attack and Speed'],
    });
    if (doubles && spe <= 60) {
      const room: SpreadTip['sp'] = [32, 0, 0, 0, 2, 0];
      room[a] = 32;
      push({
        nature: physical ? 'brave' : 'quiet',
        sp: room,
        label: ['Para Trick Room (lento)', 'For Trick Room (slow)'],
      });
    }
  }
  push({
    nature: bulkyNature(pokemon),
    sp: [32, 0, 17, 0, 17, 0],
    label: ['Resistente (PS e defesas)', 'Bulky (HP and defenses)'],
  });
  return tips;
}

/**
 * A team that arrived with species only (from the Randomizer) gets a starting set for each
 * member: the most used set in Champions, or else the fitting nature and the suggested moves,
 * all legal in the team's game. Members that already have moves stay as they are.
 */
export function fillTeam(dex: TbDex, team: Team, usage: TbUsage | null | undefined): Team {
  const competitive = team.mode === 'competitive';
  const members: TeamMember[] = [...team.members];
  const items = new Set(members.flatMap((m) => (m.item ? [m.item] : [])));
  members.forEach((member, i) => {
    const pokemon = dex.byId.get(member.species);
    if (!pokemon || member.moves.length) return;
    if (competitive) {
      const set = memberFromPick(dex, pokemon, usage?.pokemon[pokemon.id], items);
      if (set.item) items.add(set.item);
      members[i] = set;
      // Rarely used on the ladder: no set to copy, so it gets the suggestions below.
      if (set.moves.length) return;
    }
    const next = { ...members[i] };
    if (!dex.noNatures) next.nature = suggestNature(pokemon);
    members[i] = next;
    // Each member's moves count the coverage of the ones already filled.
    next.moves = suggestMoves(dex, { ...team, members }, i)
      .slice(0, 4)
      .map((tip) => tip.id);
  });
  return { ...team, members };
}

/** Four different moves drawn from all it can learn in the game. */
export function randomMoves(
  dex: TbDex,
  pokemon: TbPokemon,
  random: () => number = Math.random,
): string[] {
  const options = [...new Set([...pokemon.moves, ...Object.keys(pokemon.prevoMoves ?? {})])].filter(
    (id) => dex.moves[id] && id !== 'struggle',
  );
  const picked: string[] = [];
  while (picked.length < 4 && options.length) {
    picked.push(...options.splice(Math.floor(random() * options.length), 1));
  }
  return picked;
}
