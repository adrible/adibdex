import { typeMultiplier } from '@/lib/type-effectiveness';
import type { GameMon, GamesIndex } from './data';
import { seededRandom } from './daily';
import { hardLeague } from './career-hard';
import {
  LEAGUES,
  MAGNARA_ROTATION,
  type CareerRegion,
  type League,
  type Trainer,
} from './career-data';

/*
 * Mestre Pokémon: build a team from random offers, then a simulation takes it through the
 * gyms, the Elite Four and the champion. Each battle is a row of one-on-one duels decided by
 * base stats and type matchups, with some luck; a lost battle ends the journey.
 */

export const TEAM_SIZE = 6;
export const OFFERS = 3;
export const REROLLS = 2;
/** Normal, or HARD: every trainer with 6 Pokémon, regions unlocked one by one. */
export type Mode = 'normal' | 'hard';
/** Magnara and the Hard mode: no new options, you keep one of the 3 shown. */
export const rerollsFor = (region: CareerRegion, mode: Mode = 'normal') =>
  region === 'nacional' || mode === 'hard' ? 0 : REROLLS;
/** Chance of an offered Pokémon coming shiny (cosmetic, like in the games but kinder). */
export const SHINY_CHANCE = 0.0125;

/** Rolled on every pick, so each player has their own luck (even in the daily challenge). */
export const rollShiny = (random: () => number = Math.random) => random() < SHINY_CHANCE;

/**
 * Pokémon that can be offered: the region's species (every fully evolved one in the mega
 * region), plus the Mega Evolutions of those species.
 */
export function careerPool(data: GamesIndex, region: CareerRegion) {
  // The mega region (HARD MODE) only offers fully evolved Pokémon: every pick gives some hope.
  const species =
    region === 'nacional'
      ? data.species.filter((m) => m.final)
      : data.species.filter((m) => m.region === region);
  // A Mega keeps its base Pokémon's region.
  const megas = data.megaForms.filter((m) => region === 'nacional' || m.region === region);
  return [...species, ...megas];
}

/**
 * The rare groups: legendaries and mythicals, Megas, Paradox Pokémon and Ultra Beasts; and,
 * only where a draft gives them a share (Madness), the pseudo-legendaries.
 */
type Rarity = 'legendary' | 'mega' | 'paradox' | 'pseudo';
function rarity(mon: GameMon, shares: RareShares): Rarity | null {
  if (mon.flags.includes('mega-form')) return 'mega';
  if (mon.flags.includes('legendary') || mon.flags.includes('mythical')) return 'legendary';
  if (mon.flags.includes('paradox') || mon.flags.includes('ultra-beast')) return 'paradox';
  if (shares.pseudo && mon.flags.includes('pseudo')) return 'pseudo';
  return null;
}

/**
 * Chance of each offer coming from a rare group, whatever the region: a region full of
 * legendaries (Alola, Paldea, the mega region) is no easier. With 18 offers per draft, about 1
 * draft in 15 shows a legendary, 1 in 15 a Mega and 1 in 10 a Paradox/Ultra Beast.
 */
export type RareShares = Record<Exclude<Rarity, 'pseudo'>, number> & { pseudo?: number };
export const RARE_SHARE: RareShares = {
  legendary: 0.004,
  mega: 0.004,
  paradox: 0.006,
};

/** Weight within its group: fully evolved ones a bit more, babies less, legendary Megas rarer. */
function baseWeight(mon: GameMon) {
  if (mon.flags.includes('mega-form'))
    return mon.flags.includes('legendary') || mon.flags.includes('mythical') ? 0.25 : 1;
  if (mon.flags.includes('baby')) return 0.4;
  return mon.final ? 1.3 : 1;
}

/** Each option's weight: commons by base weight, each rare group sharing its fixed slice. */
function weights(options: GameMon[], shares: RareShares) {
  const totals = new Map<Rarity | null, number>();
  for (const m of options)
    totals.set(rarity(m, shares), (totals.get(rarity(m, shares)) ?? 0) + baseWeight(m));
  const common = totals.get(null) ?? 0;
  const rareShare = [...totals.keys()].reduce((sum, r) => sum + (r ? (shares[r] ?? 0) : 0), 0);
  // Common weight is 1 - rareShare of the whole; each rare group gets its share of that.
  const unit = common > 0 ? common / (1 - rareShare) : 1;
  return options.map((m) => {
    const r = rarity(m, shares);
    const base = baseWeight(m);
    return r && common > 0 ? (unit * (shares[r] ?? 0) * base) / totals.get(r)! : base;
  });
}

/** Three options for a round; the same seed, round and reroll always give the same ones. */
export function offers(
  pool: GameMon[],
  seed: string,
  round: number,
  reroll: number,
  taken: number[],
  shares: RareShares = RARE_SHARE,
) {
  const random = seededRandom(`mestre:${seed}:${round}:${reroll}`);
  const left = pool.filter((m) => !taken.includes(m.id));
  const picked: GameMon[] = [];
  while (picked.length < OFFERS && picked.length < left.length) {
    const options = left.filter((m) => !picked.includes(m));
    const w = weights(options, shares);
    let roll = random() * w.reduce((sum, x) => sum + x, 0);
    const mon = options.find((_, i) => (roll -= w[i]) <= 0) ?? options[options.length - 1];
    picked.push(mon);
  }
  return picked;
}

/**
 * Ditto: on the player's team it transforms into the first opposing Pokémon it faces in each
 * battle (types and base stats) and keeps that form until the battle ends.
 */
export const DITTO = 132;

/** Best multiplier among the attacker's own types (moves of its type), immunities as 0.25. */
const attacks = new WeakMap<GameMon, Map<GameMon, number>>();
function attack(attacker: GameMon, defender: GameMon) {
  // Remembered: the best-team estimate replays thousands of battles.
  let row = attacks.get(attacker);
  if (!row) attacks.set(attacker, (row = new Map()));
  let value = row.get(defender);
  if (value === undefined) {
    value = Math.max(...attacker.types.map((t) => typeMultiplier(t, defender.types)), 0.25);
    row.set(defender, value);
  }
  return value;
}

export interface TeamRating {
  /** 0 to 100. */
  total: number;
  power: number;
  coverage: number;
  defense: number;
}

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

/** The team coefficient: base stats, types it hits hard and weaknesses it shares. */
export function rateTeam(team: GameMon[]): TeamRating {
  const average = team.reduce((sum, m) => sum + m.bst, 0) / Math.max(1, team.length);
  const power = Math.max(0, Math.min(1, (average - 300) / 300));
  const hit = TYPES.filter((defender) =>
    team.some((m) => m.types.some((t) => typeMultiplier(t, [defender]) >= 2)),
  );
  const coverage = hit.length / TYPES.length;
  const worst = Math.max(
    ...TYPES.map((t) => team.filter((m) => typeMultiplier(t, m.types) > 1).length),
  );
  const defense = Math.max(0, Math.min(1, 1 - (worst - 1) / 4));
  return {
    total: Math.round(100 * (0.6 * power + 0.25 * coverage + 0.15 * defense)),
    power: Math.round(power * 100),
    coverage: Math.round(coverage * 100),
    defense: Math.round(defense * 100),
  };
}

export interface Duel {
  mine: number;
  theirs: number;
  won: boolean;
  /** Type multiplier of the winner's attack. */
  hit: number;
  /** HP left after the duel (0 to 1), for the live battle. */
  mineHp: number;
  theirsHp: number;
  /** The Pokémon the player's Ditto has turned into for this battle. */
  form?: number;
}

/** `madness`: a round of the Madness tournament (index 0 to 3, the last one the final). */
export type Stage = 'gym' | 'elite' | 'champion' | 'master' | 'madness';

export interface Battle {
  trainer: Trainer;
  stage: Stage;
  /** Position within its stage (gym number, Elite Four member). */
  index: number;
  won: boolean;
  duels: Duel[];
  /** The Pokémon of the team with the most knockouts. */
  mvp?: number;
}

/** How strong each opponent plays, against the team's base stats. */
function strength(stage: Stage, index: number, count: number) {
  if (stage === 'gym') return 0.72 + (0.27 * index) / Math.max(1, count - 1);
  if (stage === 'elite') return 1.05 + 0.03 * index;
  return 1.18;
}

/**
 * The trainer's next Pokémon: the one the player's team handles worst (the lowest of the
 * player's best answers), with a little luck among near ties; the ace (last of the team, as in
 * the games) waits until it is alone. Returns an index into `foes`.
 */
export function pickFoe(
  foes: GameMon[],
  left: number[],
  answer: (foe: GameMon) => number,
  random: () => number,
) {
  const ace = foes.length - 1;
  const options = left.length > 1 ? left.filter((i) => i !== ace) : left;
  const scores = options.map((i) => answer(foes[i]));
  const best = Math.min(...scores);
  const close = options.filter((_, k) => scores[k] <= best * 1.1);
  return close[Math.floor(random() * close.length)];
}

export function battle(
  team: GameMon[],
  trainer: Trainer,
  stage: Stage,
  index: number,
  factor: number,
  byId: Map<number, GameMon>,
  random: () => number,
): Battle {
  const hp = new Map(team.map((m) => [m.id, 1]));
  const knockouts = new Map<number, number>();
  const duels: Duel[] = [];
  const foes = trainer.team.map((id) => byId.get(id)).filter(Boolean) as GameMon[];
  /** Ditto's form in this battle; before it transforms, it would copy the foe it meets. */
  let ditto: GameMon | undefined;
  const as = (mine: GameMon, foe: GameMon) => (mine.id === DITTO ? (ditto ?? foe) : mine);
  const ratio = (mine: GameMon, foe: GameMon, foeHp: number) => {
    const self = as(mine, foe);
    return (
      ((self.bst * (0.35 + 0.65 * hp.get(mine.id)!)) / (foe.bst * factor * (0.35 + 0.65 * foeHp))) *
      Math.sqrt(attack(self, foe) / attack(foe, self))
    );
  };
  const alive = () => team.filter((m) => hp.get(m.id)! > 0);
  /** The player's pick against a foe: best matchup, but keeping the only answer to a threat. */
  const score = (mine: GameMon, foe: GameMon, foeHp: number, waiting: GameMon[]) => {
    const standing = alive();
    const onlyAnswer = waiting.some(
      (w) =>
        attack(as(mine, foe), w) >= 2 &&
        standing.filter((m) => attack(as(m, foe), w) >= 2).length === 1,
    );
    return ratio(mine, foe, foeHp) * (onlyAnswer ? 0.85 : 1);
  };

  const left = foes.map((_, i) => i);
  let current = -1;
  let foeHp = 1;
  while (left.length) {
    const standing = alive();
    if (!standing.length) break;
    if (current < 0) {
      // A new Pokémon from the trainer: the one the player's team answers worst.
      current = pickFoe(
        foes,
        left,
        (foe) => Math.max(...standing.map((m) => ratio(m, foe, 1))),
        random,
      );
      foeHp = 1;
    }
    const foe = foes[current];
    const waiting = left.filter((i) => i !== current).map((i) => foes[i]);
    // The player sends the best matchup still standing.
    const mine = standing.reduce((best, m) =>
      score(m, foe, foeHp, waiting) > score(best, foe, foeHp, waiting) ? m : best,
    );
    if (mine.id === DITTO && !ditto) ditto = foe;
    const self = as(mine, foe);
    const r = ratio(mine, foe, foeHp);
    const chance = r ** 3 / (1 + r ** 3);
    const won = random() < chance;
    if (won) {
      hp.set(mine.id, Math.max(0.05, hp.get(mine.id)! - (1 - chance) * 0.9 - 0.05));
      knockouts.set(mine.id, (knockouts.get(mine.id) ?? 0) + 1);
      left.splice(left.indexOf(current), 1);
      current = -1;
    } else {
      foeHp = Math.max(0.05, foeHp - chance * 0.9 - 0.05);
      hp.set(mine.id, 0);
    }
    duels.push({
      mine: mine.id,
      theirs: foe.id,
      won,
      hit: won ? attack(self, foe) : attack(foe, self),
      mineHp: hp.get(mine.id)!,
      theirsHp: won ? 0 : foeHp,
      ...(mine.id === DITTO && ditto ? { form: ditto.id } : {}),
    });
  }
  const mvp = [...knockouts].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { trainer, stage, index, won: left.length === 0, duels, mvp };
}

/**
 * Fine-tuning per region, from simulations (always picking the strongest offer): about 20% of
 * good drafts become Pokémon Master in every region; in the mega region (HARD MODE) about 5%
 * beat Blue, and about a third of those beat Red.
 */
export const REGION_TUNING: Partial<Record<CareerRegion, number>> = {
  kanto: 0.965,
  johto: 0.93,
  hoenn: 0.935,
  sinnoh: 0.965,
  unova: 1.06,
  kalos: 1.01,
  alola: 0.95,
  galar: 1.01,
  paldea: 0.985,
  nacional: 1.04,
};

/**
 * Regions whose Pokémon are stronger on average (Paldea and its Paradox Pokémon) get tougher
 * opponents, so every region is about as hard; the National "mega region" is harder.
 */
const scales = new WeakMap<GamesIndex, Map<CareerRegion, number>>();
function regionScale(data: GamesIndex, region: CareerRegion) {
  let known = scales.get(data);
  if (!known) scales.set(data, (known = new Map()));
  if (!known.has(region)) known.set(region, computeScale(data, region));
  return known.get(region)!;
}
function computeScale(data: GamesIndex, region: CareerRegion) {
  const finals = careerPool(data, region).filter(
    (m) =>
      m.final && !['legendary', 'mythical', 'mega-form'].some((flag) => m.flags.includes(flag)),
  );
  const average = finals.reduce((sum, m) => sum + m.bst, 0) / Math.max(1, finals.length);
  return ((average || 485) / 485) * (REGION_TUNING[region] ?? 1);
}

/**
 * The league of a journey. In Magnara each gym's leader is drawn (by the seed) among the
 * gym's own and the other leaders of its type; elsewhere the league is fixed.
 */
export function leagueFor(region: CareerRegion, seed: string): League {
  const league = LEAGUES[region];
  if (region !== 'nacional') return league;
  const random = seededRandom(`ginasios:${seed}`);
  return {
    ...league,
    gyms: league.gyms.map((gym) => {
      const leaders = [gym, ...(MAGNARA_ROTATION[gym.type!] ?? [])];
      return { ...leaders[Math.floor(random() * leaders.length)], badge: gym.badge };
    }),
  };
}

/**
 * Hard fine-tuning per region, from simulations (always picking the strongest offer, no
 * rerolls): about 10% of drafts become Pokémon Master in each region; in Magnara about 5% beat
 * Blue.
 */
export const HARD_TUNING: Partial<Record<CareerRegion, number>> = {
  kanto: 0.945,
  johto: 1.009,
  hoenn: 0.976,
  sinnoh: 0.967,
  unova: 0.868,
  kalos: 0.91,
  alola: 0.974,
  galar: 0.961,
  paldea: 0.948,
  nacional: 0.969,
};
const hardScale = (region: CareerRegion, mode: Mode) =>
  mode === 'hard' ? (HARD_TUNING[region] ?? 1) : 1;

/** The league a journey faces: in Hard, every trainer with 6 Pokémon. */
let lastLeague: { key: string; data: GamesIndex; league: League } | null = null;
export function journeyLeague(data: GamesIndex, region: CareerRegion, seed: string, mode: Mode) {
  // The last one is remembered: the best-team estimate replays the same league many times.
  const key = `${region}:${seed}:${mode}`;
  if (lastLeague?.key === key && lastLeague.data === data) return lastLeague.league;
  const base = leagueFor(region, seed);
  const league = mode === 'hard' ? hardLeague(region, base, data) : base;
  lastLeague = { key, data, league };
  return league;
}

/** The whole journey, until the champion or the first lost battle. */
export function simulate(
  data: GamesIndex,
  team: GameMon[],
  region: CareerRegion,
  seed: string,
  mode: Mode = 'normal',
  /** Another source of luck, to replay the same league many times (the best-team estimate). */
  luck?: string,
) {
  const league = journeyLeague(data, region, seed, mode);
  const scale = regionScale(data, region) * hardScale(region, mode);
  const random = seededRandom(luck ?? `jornada:${seed}:${team.map((m) => m.id).join('-')}`);
  const steps: [Trainer, Stage, number, number][] = [
    ...league.gyms.map(
      (t, i) =>
        [t, 'gym', i, strength('gym', i, league.gyms.length)] as [Trainer, Stage, number, number],
    ),
    ...league.elite.map(
      (t, i) =>
        [t, 'elite', i, strength('elite', i, league.elite.length)] as [
          Trainer,
          Stage,
          number,
          number,
        ],
    ),
    [league.champion, 'champion', 0, strength('champion', 0, 1)],
  ];
  const battles: Battle[] = [];
  for (const [trainer, stage, index, factor] of steps) {
    const result = battle(team, trainer, stage, index, factor * scale, data.byId, random);
    battles.push(result);
    if (!result.won) break;
  }
  return battles;
}

export interface MonStats {
  id: number;
  /** Duels fought, opponents knocked out, times it fainted, wins with a super effective hit. */
  duels: number;
  knockouts: number;
  faints: number;
  superEffective: number;
}

/** Each team member's numbers over the whole journey, in team order. */
export function journeyStats(team: GameMon[], battles: Battle[]): MonStats[] {
  const stats = new Map(
    team.map((m) => [m.id, { id: m.id, duels: 0, knockouts: 0, faints: 0, superEffective: 0 }]),
  );
  for (const duel of battles.flatMap((b) => b.duels)) {
    const row = stats.get(duel.mine);
    if (!row) continue;
    row.duels++;
    if (duel.won) {
      row.knockouts++;
      if (duel.hit >= 2) row.superEffective++;
    } else row.faints++;
  }
  return [...stats.values()];
}

/** The journey's MVP: most knockouts over every battle; ties go to the fewest faints. */
export function journeyMvp(battles: Battle[]) {
  const knockouts = new Map<number, number>();
  const faints = new Map<number, number>();
  for (const duel of battles.flatMap((b) => b.duels)) {
    const tally = duel.won ? knockouts : faints;
    tally.set(duel.mine, (tally.get(duel.mine) ?? 0) + 1);
  }
  const best = [...knockouts].sort(
    (a, b) => b[1] - a[1] || (faints.get(a[0]) ?? 0) - (faints.get(b[0]) ?? 0),
  )[0];
  return best ? { id: best[0], knockouts: best[1] } : null;
}

/** Everything was beaten: the team became Pokémon Master. */
export const isMaster = (battles: Battle[]) =>
  battles.length > 0 &&
  battles[battles.length - 1].stage === 'champion' &&
  battles[battles.length - 1].won;

/** The team taken to Mt. Silver (the secret battle), saved for its page. */
export const SILVER_KEY = 'mestre:monte-prateado';
export interface SilverTrip {
  region: CareerRegion;
  seed: string;
  daily: boolean;
  day: string;
  picks: number[];
  shinies?: number[];
  /** Missing in trips saved before the Hard mode: normal. */
  mode?: Mode;
}

/** Red's result after a journey (true: beaten), once he was faced; null before that. */
export const silverResultKey = (seed: string) => `mestre:prateado:${seed}`;

/** How strong the secret last trainer plays, above the champion. */
export const MASTER_STRENGTH = 1.55;

/** The secret battle after the champion (Red on Mt. Silver); null where there is none. */
export function simulateMaster(
  data: GamesIndex,
  team: GameMon[],
  region: CareerRegion,
  seed: string,
  mode: Mode = 'normal',
): Battle | null {
  const master = journeyLeague(data, region, seed, mode).master;
  if (!master) return null;
  const random = seededRandom(`monte-prateado:${seed}:${team.map((m) => m.id).join('-')}`);
  const factor = MASTER_STRENGTH * regionScale(data, region) * hardScale(region, mode);
  return battle(team, master, 'master', 0, factor, data.byId, random);
}

/**
 * Share of simulated journeys (always keeping the strongest of the offers, no rerolls) that
 * beat the champion and, where there is one, the secret last trainer. Used to tune difficulty.
 */
export function simulationRates(
  data: GamesIndex,
  region: CareerRegion,
  runs: number,
  mode: Mode = 'normal',
) {
  const pool = careerPool(data, region);
  let champion = 0;
  let master = 0;
  for (let i = 0; i < runs; i++) {
    const seed = `sim-${region}-${i}`;
    const picks: GameMon[] = [];
    for (let round = 0; round < TEAM_SIZE; round++) {
      const options = offers(
        pool,
        seed,
        round,
        0,
        picks.map((m) => m.id),
      );
      picks.push(options.reduce((best, m) => (m.bst > best.bst ? m : best)));
    }
    if (!isMaster(simulate(data, picks, region, seed, mode))) continue;
    champion++;
    if (simulateMaster(data, picks, region, seed, mode)?.won) master++;
  }
  return { champion: champion / runs, master: master / runs };
}

/** Arceus, the secret last battle of Magnara in Hard: you and Red together against it. */
export const ARCEUS = 493;
/** How hard Arceus hits and how much it takes, tuned so that it stays rare. */
export const ARCEUS_POWER = 0.39;
export const ARCEUS_BULK = 1.5;

export interface ArceusTurn {
  /** Your Pokémon and Red's in the field (Red's is null once his team is down). */
  mine: number;
  red: number | null;
  /** Arceus' type this turn (the plate it took) and who it hit. */
  type: string;
  target: 'mine' | 'red';
  /** Multiplier of Arceus' hit and of each attack on it. */
  hit: number;
  mineHit: number;
  redHit: number;
  /** HP after the turn, 0 to 1. */
  mineHp: number;
  redHp: number;
  arceusHp: number;
  fainted?: 'mine' | 'red';
  /** From half its HP on, Arceus judges for real: a new plate every turn, harder hits. */
  judging: boolean;
}

/** Arceus' result after a Hard journey (true: beaten), once faced; null before that. */
export const arceusResultKey = (seed: string) => `mestre:arceus:${seed}`;

/**
 * The double battle: your Pokémon and Red's against Arceus. Each turn Arceus takes the type
 * that hits one of the two hardest while taking the least from both, and hits it; then both
 * attack it. A fainted Pokémon is replaced by the next of its trainer. You win when Arceus
 * falls and lose when your 6 are down, even if Red still has Pokémon.
 */
export function simulateArceus(data: GamesIndex, team: GameMon[], seed: string) {
  const random = seededRandom(`arceus:${seed}:${team.map((m) => m.id).join('-')}`);
  const reds = (journeyLeague(data, 'nacional', seed, 'hard').master?.team ?? [])
    .map((id) => data.byId.get(id))
    .filter(Boolean) as GameMon[];
  const arceus = data.byId.get(ARCEUS)!;
  // Your Ditto comes in already transformed into Arceus, the first (and only) foe.
  const side = team.map((m) =>
    m.id === DITTO ? { ...m, types: arceus.types, bst: arceus.bst } : m,
  );
  const hp = new Map<GameMon, number>([...side, ...reds].map((m) => [m, 1]));
  const hitOn = (type: string, mon: GameMon) => typeMultiplier(type, mon.types);
  const attackOn = (mon: GameMon, type: string) =>
    Math.max(...mon.types.map((t) => typeMultiplier(t, [type])), 0.25);
  /**
   * Who comes in next, for you and for Red alike: the best type matchup against Arceus' current
   * plate (hits it hard, takes little from it), with base stats; at the start, the strongest.
   */
  const pick = (side: GameMon[], plate: string | null) =>
    side
      .filter((m) => hp.get(m)! > 0)
      .reduce<GameMon | null>((best, m) => {
        const value = (x: GameMon) =>
          plate ? x.bst * Math.sqrt(attackOn(x, plate) / Math.max(0.25, hitOn(plate, x))) : x.bst;
        return !best || value(m) > value(best) ? m : best;
      }, null);
  const next = (side: GameMon[]) => pick(side, plate);
  const nextRed = () => pick(reds, plate);
  let plate: string | null = null;

  let mine = next(side);
  let red = nextRed();
  let arceusHp = 1;
  const turns: ArceusTurn[] = [];
  while (mine && arceusHp > 0 && turns.length < 200) {
    const field = [mine, red].filter(Boolean) as GameMon[];
    const judging = arceusHp <= 0.5;
    // The plate: best hit on one of the two, against what both can do to it. Before the
    // judgment Arceus keeps a plate for two turns; then it changes every turn.
    const keep: boolean = !judging && plate !== null && turns.length % 2 === 1;
    const type: string = keep
      ? plate!
      : TYPES.reduce((best, t) => {
          const score = (x: string) =>
            Math.max(...field.map((m) => hitOn(x, m))) /
            Math.sqrt(field.reduce((sum, m) => sum + attackOn(m, x), 0) / field.length);
          return score(t) > score(best) ? t : best;
        });
    plate = type;
    // Arceus aims at both: whoever takes more from this plate (type and base stats) is hit more
    // often, but the other one is never safe (a neutral hit on Snorlax still comes).
    const harm = (m: GameMon) => hitOn(type, m) / m.bst;
    const target: 'mine' | 'red' =
      red && random() < harm(red) / (harm(red) + harm(mine)) ? 'red' : 'mine';
    const victim = target === 'red' ? red! : mine;
    const hit = hitOn(type, victim);
    const luck = () => 0.85 + 0.3 * random();
    hp.set(
      victim,
      Math.max(
        0,
        hp.get(victim)! -
          0.42 * ARCEUS_POWER * (judging ? 1.15 : 1) * (arceus.bst / victim.bst) * hit * luck(),
      ),
    );
    const mineHit = attackOn(mine, type);
    const redHit = red ? attackOn(red, type) : 0;
    for (const [mon, mult] of [
      [mine, mineHit],
      [red, redHit],
    ] as [GameMon | null, number][])
      if (mon && hp.get(mon)! > 0)
        arceusHp -= (0.05 / ARCEUS_BULK) * (mon.bst / arceus.bst) * mult * luck();
    arceusHp = Math.max(0, arceusHp);
    const fainted = hp.get(victim)! <= 0 ? target : undefined;
    turns.push({
      mine: mine.id,
      red: red?.id ?? null,
      type,
      target,
      hit,
      mineHit,
      redHit,
      mineHp: hp.get(mine)!,
      redHp: red ? hp.get(red)! : 0,
      arceusHp,
      fainted,
      judging,
    });
    if (fainted === 'mine') mine = next(side);
    if (fainted === 'red') red = nextRed();
  }
  return { won: arceusHp <= 0, turns };
}
