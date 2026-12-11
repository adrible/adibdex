/*
 * Capture chance of each Poké Ball, with the formula of each generation (Bulbapedia's "Catch
 * rate" and The Cave of Dragonflies' research on the games' code):
 * - Generation 1: two random numbers, the ball's range and the HP factor f.
 * - Generation 2: one roll against the modified catch rate a; balls change the rate itself.
 * - Generations 3 and 4: a, then four shake checks against b = 1048560 / ⁴√(16711680 / a).
 * - Generation 5: three shake checks (b = 65536 / ⁴√(255 / X)) and critical captures.
 * - Generations 6 to 9: four shake checks (b = 65536 / (255 / X)^(3/16)), critical captures,
 *   and from 8 on the low-level bonus and the penalty for Pokémon above the player's badges.
 * The chance is exact for the inputs; random factors (IVs) only move the HP numbers.
 */

export type Status = 'none' | 'sleep' | 'freeze' | 'paralysis' | 'burn' | 'poison';

export type BallId =
  | 'poke'
  | 'great'
  | 'ultra'
  | 'master'
  | 'safari'
  | 'sport'
  | 'park'
  | 'net'
  | 'dive'
  | 'nest'
  | 'repeat'
  | 'timer'
  | 'luxury'
  | 'premier'
  | 'dusk'
  | 'heal'
  | 'quick'
  | 'level'
  | 'lure'
  | 'moon'
  | 'friend'
  | 'love'
  | 'heavy'
  | 'fast'
  | 'dream'
  | 'beast';

export const BALL_NAMES: Record<BallId, string> = {
  poke: 'Poké Ball',
  great: 'Great Ball',
  ultra: 'Ultra Ball',
  master: 'Master Ball',
  safari: 'Safari Ball',
  sport: 'Sport Ball',
  park: 'Park Ball',
  net: 'Net Ball',
  dive: 'Dive Ball',
  nest: 'Nest Ball',
  repeat: 'Repeat Ball',
  timer: 'Timer Ball',
  luxury: 'Luxury Ball',
  premier: 'Premier Ball',
  dusk: 'Dusk Ball',
  heal: 'Heal Ball',
  quick: 'Quick Ball',
  level: 'Level Ball',
  lure: 'Lure Ball',
  moon: 'Moon Ball',
  friend: 'Friend Ball',
  love: 'Love Ball',
  heavy: 'Heavy Ball',
  fast: 'Fast Ball',
  dream: 'Dream Ball',
  beast: 'Beast Ball',
};

/** Item sprite in PokeAPI's sprites repository. */
export const ballSprite = (ball: BallId) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${ball}-ball.png`;

const BASIC: BallId[] = ['poke', 'great', 'ultra'];
const HOENN: BallId[] = [...BASIC, 'net', 'dive', 'nest', 'repeat', 'timer', 'luxury', 'premier'];
const SINNOH: BallId[] = [...HOENN, 'dusk', 'heal', 'quick'];
const APRICORN: BallId[] = ['level', 'lure', 'moon', 'friend', 'love', 'heavy', 'fast'];

export interface CatchGame {
  id: string;
  generation: number;
  /** Highest National Pokédex number in the game's generation. */
  lastSpecies: number;
  /** Balls the player can get and throw at wild Pokémon, Master Ball last. */
  balls: BallId[];
  /** Black/White and Black 2/White 2: dark grass. */
  darkGrass?: boolean;
  /** Sun/Moon: a Heavy Ball that leaves the rate at 0 or less always fails. */
  heavyCanFail?: boolean;
  /** Scarlet/Violet: the Lure Ball works on Pokémon on or in the water, not only hooked ones. */
  lureOnWater?: boolean;
  /** Sword/Shield and BDSP: the badge that lifts the level penalty. */
  badge?: string;
}

const game = (
  id: string,
  generation: number,
  lastSpecies: number,
  balls: BallId[],
  extra: Partial<CatchGame> = {},
): CatchGame => ({ id, generation, lastSpecies, balls: [...balls, 'master'], ...extra });

const GEN2: BallId[] = [...BASIC, ...APRICORN, 'park'];
const GEN7: BallId[] = [...SINNOH, ...APRICORN, 'beast'];
const GEN8: BallId[] = [...SINNOH, ...APRICORN, 'dream', 'beast', 'safari', 'sport'];

/** Games of the calculator, in release order (Let's Go and the Legends games work otherwise). */
export const CATCH_GAMES: CatchGame[] = [
  game('red-blue', 1, 151, [...BASIC, 'safari']),
  game('yellow', 1, 151, [...BASIC, 'safari']),
  game('gold-silver', 2, 251, GEN2),
  game('crystal', 2, 251, GEN2),
  game('ruby-sapphire', 3, 386, [...HOENN, 'safari']),
  game('emerald', 3, 386, [...HOENN, 'safari']),
  game('firered-leafgreen', 3, 386, [...HOENN, 'safari']),
  game('diamond-pearl', 4, 493, [...SINNOH, 'safari']),
  game('platinum', 4, 493, [...SINNOH, 'safari']),
  game('heartgold-soulsilver', 4, 493, [...SINNOH, ...APRICORN, 'safari', 'sport']),
  game('black-white', 5, 649, SINNOH, { darkGrass: true }),
  game('black-2-white-2', 5, 649, SINNOH, { darkGrass: true }),
  game('x-y', 6, 721, SINNOH),
  game('omega-ruby-alpha-sapphire', 6, 721, SINNOH),
  game('sun-moon', 7, 802, GEN7, { heavyCanFail: true }),
  game('ultra-sun-ultra-moon', 7, 807, GEN7),
  game('sword-shield', 8, 898, GEN8, { badge: 'Dragon' }),
  game('brilliant-diamond-shining-pearl', 8, 493, [...SINNOH, 'safari'], { badge: 'Beacon' }),
  game('scarlet-violet', 9, 1025, GEN8, { lureOnWater: true }),
];

export interface Target {
  id: number;
  /** Species catch rate, 3 to 255. */
  rate: number;
  baseHp: number;
  baseSpeed: number;
  /** Hectograms, like PokeAPI. */
  weight: number;
  types: string[];
  genderless: boolean;
  /** Evolves with a Moon Stone (Moon Ball). */
  moonStone: boolean;
}

/** Pokédex buckets for critical captures (and dark grass): species registered as caught. */
export const DEX_BUCKETS = ['0-30', '31-150', '151-300', '301-450', '451-600', '601+'] as const;
export type DexBucket = (typeof DEX_BUCKETS)[number];

export interface Situation {
  level: number;
  /** Current and maximum HP of the wild Pokémon. */
  hp: number;
  maxHp: number;
  status: Status;
  /** 1 = the first turn of the battle. */
  turn: number;
  /** Level of the player's Pokémon in battle (Level Ball). */
  myLevel: number;
  /** At night or in a cave (Dusk Ball). */
  dark: boolean;
  /** Hooked with a fishing rod (Lure Ball; Dive Ball from generation 4 on). */
  fishing: boolean;
  /** Surfing or on the water (Dive Ball; Lure Ball in Scarlet/Violet). */
  surfing: boolean;
  /** Underwater after Dive (generation 3 Dive Ball). */
  underwater: boolean;
  /** Its species is already registered as caught (Repeat Ball). */
  caught: boolean;
  /** The player's Pokémon is the same species and the opposite gender (Love Ball). */
  loveMatch: boolean;
  /** Species registered as caught: critical captures and, in Black/White, dark grass. */
  dex: DexBucket;
  /** Black/White: in dark grass. */
  darkGrass: boolean;
  /** Sword/Shield, BDSP: the wild Pokémon is above the player's level before the badge. */
  overLevel: boolean;
  /** Scarlet/Violet: badges missing to make a Pokémon of its level obey. */
  badgesMissing: number;
}

export const DEFAULT_SITUATION: Situation = {
  level: 10,
  hp: 1,
  maxHp: 1,
  status: 'none',
  turn: 1,
  myLevel: 10,
  dark: false,
  fishing: false,
  surfing: false,
  underwater: false,
  caught: false,
  loveMatch: false,
  dex: '31-150',
  darkGrass: false,
  overLevel: false,
  badgesMissing: 0,
};

/** Shedinja always has 1 HP. */
const SHEDINJA = 292;
/** Ultra Beasts: the Beast Ball is for them, every other ball is ×0.1 against them. */
export const ULTRA_BEASTS = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806]);

/**
 * Maximum HP of a wild Pokémon, with average individual values (DV 8 in generations 1 and 2,
 * IV 15 later) and no effort values, like a freshly met Pokémon.
 */
export function maxHp(baseHp: number, level: number, generation: number, id = 0): number {
  if (id === SHEDINJA) return 1;
  const individual = generation <= 2 ? 16 : 15;
  return Math.floor(((2 * baseHp + individual) * level) / 100) + level + 10;
}

/** What a ball does here: a multiplier, a bonus added to the species rate, or a sure catch. */
export interface BallEffect {
  multiplier: number;
  /** Heavy Ball: added to the species catch rate. */
  rateBonus: number;
  /** Generation 2 and HeartGold/SoulSilver's Apricorn balls multiply the species rate. */
  onRate: boolean;
  sure: boolean;
  /** The ball's condition holds now (it beats a plain Poké Ball). */
  active: boolean;
  /** It never works here (Sun/Moon's Heavy Ball on a light Pokémon). */
  fails?: boolean;
}

const plain = (multiplier = 1, active = multiplier > 1): BallEffect => ({
  multiplier,
  rateBonus: 0,
  onRate: false,
  sure: false,
  active,
});

/** Heavy Ball bonus by weight (hectograms); generation 7 lowered the steps. */
export function heavyBonus(weight: number, generation: number): number {
  if (generation >= 7) {
    if (weight < 1000) return -20;
    if (weight < 2000) return 0;
    if (weight < 3000) return 20;
    return 30;
  }
  if (weight < 2048) return -20;
  if (weight < 3072) return 20;
  if (weight < 4096) return 30;
  return 40;
}

/** Level Ball: ×2 above the wild level, ×4 above twice, ×8 above four times. */
export function levelBallMultiplier(myLevel: number, level: number): number {
  if (myLevel > 4 * level) return 8;
  if (myLevel > 2 * level) return 4;
  if (myLevel > level) return 2;
  return 1;
}

/** Generation 2's Fast Ball only worked on these three (a bug in its flee list). */
const GEN2_FAST = new Set([81, 88, 114]);

export function ballEffect(
  ball: BallId,
  game: CatchGame,
  target: Target,
  s: Situation,
): BallEffect {
  const gen = game.generation;
  const turnsPassed = Math.max(0, s.turn - 1);
  // Generation 2 and HeartGold/SoulSilver multiply the species rate with the Apricorn balls.
  const apricornOnRate = gen === 2 || game.id === 'heartgold-soulsilver';
  const onRate = (multiplier: number): BallEffect => ({
    ...plain(multiplier),
    onRate: apricornOnRate,
  });
  switch (ball) {
    case 'master':
      return { ...plain(1, true), sure: true };
    case 'great':
      return plain(1.5);
    case 'ultra':
      return plain(2);
    case 'safari':
    case 'sport':
    case 'park':
      return plain(1.5);
    case 'net':
      return plain(
        target.types.includes('water') || target.types.includes('bug') ? (gen >= 7 ? 3.5 : 3) : 1,
      );
    case 'dive':
      return plain((gen === 3 ? s.underwater : s.surfing || s.fishing || s.underwater) ? 3.5 : 1);
    case 'nest': {
      if (gen <= 4) return plain(Math.max(1, (40 - s.level) / 10));
      if (gen >= 6 && s.level >= 30) return plain(1);
      return plain(Math.max(1, Math.floor(((41 - s.level) * 4096) / 10) / 4096));
    }
    case 'repeat':
      return plain(s.caught ? (gen >= 7 ? 3.5 : 3) : 1);
    case 'timer':
      return plain(
        gen <= 4
          ? Math.min(4, (turnsPassed + 10) / 10)
          : Math.min(4, 1 + (turnsPassed * 1229) / 4096),
      );
    case 'dusk':
      return plain(s.dark ? (gen >= 7 ? 3 : 3.5) : 1);
    case 'quick':
      return plain(s.turn === 1 ? (gen === 4 ? 4 : 5) : 1);
    case 'level':
      return onRate(levelBallMultiplier(s.myLevel, s.level));
    case 'lure': {
      const on = game.lureOnWater ? s.fishing || s.surfing : s.fishing;
      return onRate(on ? (gen <= 4 ? 3 : gen === 7 ? 5 : 4) : 1);
    }
    case 'moon':
      // Generation 2 checked the wrong item, so the bonus never applied.
      return onRate(gen > 2 && target.moonStone ? 4 : 1);
    case 'love': {
      // Generation 2 wanted the same gender instead of the opposite one.
      return onRate(!target.genderless && s.loveMatch ? 8 : 1);
    }
    case 'fast': {
      const fast = gen === 2 ? GEN2_FAST.has(target.id) : target.baseSpeed >= 100;
      return onRate(fast ? 4 : 1);
    }
    case 'heavy': {
      const bonus = heavyBonus(target.weight, gen);
      const fails = !!game.heavyCanFail && target.rate + bonus <= 0;
      return { ...plain(1, bonus > 0), rateBonus: bonus, fails };
    }
    case 'dream':
      return plain(s.status === 'sleep' ? 4 : 1);
    case 'beast':
      return plain(ULTRA_BEASTS.has(target.id) ? 5 : 410 / 4096, ULTRA_BEASTS.has(target.id));
    default:
      // Poké, Luxury, Premier, Heal, Friend: no bonus.
      return plain(1);
  }
}

const sleepLike = (status: Status) => status === 'sleep' || status === 'freeze';
const minorStatus = (status: Status) =>
  status === 'paralysis' || status === 'burn' || status === 'poison';

/** Generation 1: the ball's range for the first number and its divisor for the HP factor. */
function gen1Chance(ball: BallId, target: Target, s: Situation): number {
  if (ball === 'master') return 1;
  const range = ball === 'poke' ? 255 : ball === 'great' ? 200 : 150;
  const statusValue = sleepLike(s.status) ? 25 : minorStatus(s.status) ? 12 : 0;
  const divisor = ball === 'great' ? 8 : 12;
  const f = Math.min(
    255,
    Math.floor(Math.floor((s.maxHp * 255) / divisor) / Math.max(1, Math.floor(s.hp / 4))),
  );
  // First number R1 in 0..range: below the status value it is caught at once; then R1 minus
  // that value must not pass the catch rate, and a second number 0..255 must not pass f.
  const outright = Math.min(statusValue, range + 1);
  const inRate = Math.max(0, Math.min(target.rate + 1, range + 1 - statusValue));
  return (outright + inRate * ((f + 1) / 256)) / (range + 1);
}

/** Generation 2: caught when a number 0..255 does not pass a. */
function gen2Chance(effect: BallEffect, target: Target, s: Situation): number {
  let rate = Math.min(255, Math.floor(target.rate * effect.multiplier));
  rate = Math.max(1, Math.min(255, rate + effect.rateBonus));
  let max3 = 3 * s.maxHp;
  let hp2 = 2 * s.hp;
  if (max3 > 255) {
    max3 = Math.floor(Math.floor(max3 / 2) / 2);
    hp2 = Math.max(1, Math.floor(Math.floor(hp2 / 2) / 2));
  }
  let a = Math.max(1, Math.floor(((max3 - hp2) * rate) / max3));
  // Paralysis, burn and poison were meant to add 5, but a bug skips them.
  if (sleepLike(s.status)) a += 10;
  a = Math.min(255, a);
  return (a + 1) / 256;
}

/** Generations 3 and 4: four shake checks. */
function gen34Chance(effect: BallEffect, target: Target, s: Situation): number {
  const species = Math.max(
    1,
    Math.min(
      255,
      Math.floor(target.rate * (effect.onRate ? effect.multiplier : 1)) + effect.rateBonus,
    ),
  );
  const ball = effect.onRate ? 1 : effect.multiplier;
  const status = sleepLike(s.status) ? 2 : minorStatus(s.status) ? 1.5 : 1;
  const a = Math.floor(
    Math.floor(((3 * s.maxHp - 2 * s.hp) * species * ball) / (3 * s.maxHp)) * status,
  );
  if (a >= 255) return 1;
  if (a <= 0) return 0;
  const b = Math.floor(
    1048560 / Math.floor(Math.sqrt(Math.floor(Math.sqrt(Math.floor(16711680 / a))))),
  );
  return Math.min(1, b / 65536) ** 4;
}

const CRITICAL: Record<DexBucket, number> = {
  '0-30': 0,
  '31-150': 0.5,
  '151-300': 1,
  '301-450': 1.5,
  '451-600': 2,
  '601+': 2.5,
};
const DARK_GRASS: Record<DexBucket, number> = {
  '0-30': 1229 / 4096,
  '31-150': 0.5,
  '151-300': 2867 / 4096,
  '301-450': 3277 / 4096,
  '451-600': 3686 / 4096,
  '601+': 1,
};

/** Generations 5 to 9: the modified rate X (on the 0-255 scale), shake checks and criticals. */
export function modernRate(
  ballId: BallId,
  effect: BallEffect,
  game: CatchGame,
  target: Target,
  s: Situation,
): number {
  const gen = game.generation;
  // Sun/Moon let the Heavy Ball bring the rate to 0 (a sure miss); later games keep it at 1.
  const species = Math.max(game.heavyCanFail ? 0 : 1, target.rate + effect.rateBonus);
  const grass = game.darkGrass && s.darkGrass ? DARK_GRASS[s.dex] : 1;
  // Every ball but the Beast Ball works at ×0.1 (410/4096) on Ultra Beasts.
  const beast = gen >= 7 && ULTRA_BEASTS.has(target.id);
  const ball = beast && ballId !== 'beast' ? 410 / 4096 : effect.multiplier;
  const status = sleepLike(s.status) ? 2.5 : minorStatus(s.status) ? 1.5 : 1;
  let x = (((3 * s.maxHp - 2 * s.hp) * grass * species * ball) / (3 * s.maxHp)) * status;
  if (gen === 8) {
    if (game.badge && s.overLevel) x *= 410 / 4096;
    if (s.level < 20) x *= (30 - s.level) / 10;
  }
  if (gen >= 9) {
    x *= 0.8 ** Math.max(0, Math.min(8, s.badgesMissing));
    if (s.level < 13) x *= (36 - 2 * s.level) / 10;
  }
  return x;
}

function modernChance(
  ball: BallId,
  effect: BallEffect,
  game: CatchGame,
  target: Target,
  s: Situation,
) {
  const x = modernRate(ball, effect, game, target, s);
  if (x >= 255) return 1;
  if (x <= 0) return 0;
  const checks = game.generation === 5 ? 3 : 4;
  const exponent = game.generation === 5 ? 1 / 4 : 3 / 16;
  const shake = Math.min(1, Math.floor(65536 / (255 / x) ** exponent) / 65536);
  const critical = Math.floor((Math.min(255, x) * CRITICAL[s.dex]) / 6) / 256;
  return critical * shake + (1 - critical) * shake ** checks;
}

export interface BallChance {
  ball: BallId;
  chance: number;
  effect: BallEffect;
}

/** Chance of one throw of the ball, 0 to 1. */
export function catchChance(ball: BallId, game: CatchGame, target: Target, s: Situation): number {
  const effect = ballEffect(ball, game, target, s);
  if (effect.sure) return 1;
  if (effect.fails) return 0;
  if (game.generation === 1) return gen1Chance(ball, target, s);
  if (game.generation === 2) return gen2Chance(effect, target, s);
  if (game.generation <= 4) return gen34Chance(effect, target, s);
  return modernChance(ball, effect, game, target, s);
}

/** Every ball of the game with its chance, best first and Master Ball last. */
export function ballChances(game: CatchGame, target: Target, s: Situation): BallChance[] {
  return game.balls
    .map((ball, order) => ({
      ball,
      order,
      chance: catchChance(ball, game, target, s),
      effect: ballEffect(ball, game, target, s),
    }))
    .sort(
      (a, b) =>
        Number(a.ball === 'master') - Number(b.ball === 'master') ||
        b.chance - a.chance ||
        a.order - b.order,
    )
    .map(({ ball, chance, effect }) => ({ ball, chance, effect }));
}

/** Balls whose bonus depends on something only the player knows, by game. */
export function situationFields(game: CatchGame) {
  const has = (ball: BallId) => game.balls.includes(ball);
  return {
    turn: has('timer') || has('quick'),
    myLevel: has('level'),
    dark: has('dusk'),
    fishing: has('lure') || (game.generation >= 4 && has('dive')),
    surfing: (game.generation >= 4 && has('dive')) || !!game.lureOnWater,
    underwater: game.generation === 3,
    caught: has('repeat'),
    loveMatch: has('love'),
    dex: game.generation >= 5,
    darkGrass: !!game.darkGrass,
    overLevel: !!game.badge,
    badgesMissing: game.generation >= 9,
  };
}
