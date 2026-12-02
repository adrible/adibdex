import { typeMultiplier } from '@/lib/type-effectiveness';
import type { GameMon, GamesIndex } from './data';
import { seededRandom } from './daily';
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
/** The mega region is the HARD MODE: no new options, you keep one of the 3 shown. */
export const rerollsFor = (region: CareerRegion) => (region === 'nacional' ? 0 : REROLLS);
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

/** The rare groups: legendaries and mythicals, Megas, Paradox Pokémon and Ultra Beasts. */
type Rarity = 'legendary' | 'mega' | 'paradox';
function rarity(mon: GameMon): Rarity | null {
  if (mon.flags.includes('mega-form')) return 'mega';
  if (mon.flags.includes('legendary') || mon.flags.includes('mythical')) return 'legendary';
  if (mon.flags.includes('paradox') || mon.flags.includes('ultra-beast')) return 'paradox';
  return null;
}

/**
 * Chance of each offer coming from a rare group, whatever the region: a region full of
 * legendaries (Alola, Paldea, the mega region) is no easier. With 18 offers per draft, about 1
 * draft in 15 shows a legendary, 1 in 15 a Mega and 1 in 10 a Paradox/Ultra Beast.
 */
export const RARE_SHARE: Record<Rarity, number> = {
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
function weights(options: GameMon[]) {
  const totals = new Map<Rarity | null, number>();
  for (const m of options) totals.set(rarity(m), (totals.get(rarity(m)) ?? 0) + baseWeight(m));
  const common = totals.get(null) ?? 0;
  const rareShare = [...totals.keys()].reduce((sum, r) => sum + (r ? RARE_SHARE[r] : 0), 0);
  // Common weight is 1 - rareShare of the whole; each rare group gets its share of that.
  const unit = common > 0 ? common / (1 - rareShare) : 1;
  return options.map((m) => {
    const r = rarity(m);
    const base = baseWeight(m);
    return r && common > 0 ? (unit * RARE_SHARE[r] * base) / totals.get(r)! : base;
  });
}

/** Three options for a round; the same seed, round and reroll always give the same ones. */
export function offers(
  pool: GameMon[],
  seed: string,
  round: number,
  reroll: number,
  taken: number[],
) {
  const random = seededRandom(`mestre:${seed}:${round}:${reroll}`);
  const left = pool.filter((m) => !taken.includes(m.id));
  const picked: GameMon[] = [];
  while (picked.length < OFFERS && picked.length < left.length) {
    const options = left.filter((m) => !picked.includes(m));
    const w = weights(options);
    let roll = random() * w.reduce((sum, x) => sum + x, 0);
    const mon = options.find((_, i) => (roll -= w[i]) <= 0) ?? options[options.length - 1];
    picked.push(mon);
  }
  return picked;
}

/** Best multiplier among the attacker's own types (moves of its type), immunities as 0.25. */
function attack(attacker: GameMon, defender: GameMon) {
  return Math.max(...attacker.types.map((t) => typeMultiplier(t, defender.types)), 0.25);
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
}

export type Stage = 'gym' | 'elite' | 'champion' | 'master';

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

function battle(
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
  const ratio = (mine: GameMon, foe: GameMon, foeHp: number) =>
    ((mine.bst * (0.35 + 0.65 * hp.get(mine.id)!)) / (foe.bst * factor * (0.35 + 0.65 * foeHp))) *
    Math.sqrt(attack(mine, foe) / attack(foe, mine));

  let foeIndex = 0;
  let foeHp = 1;
  while (foeIndex < foes.length) {
    const foe = foes[foeIndex];
    const alive = team.filter((m) => hp.get(m.id)! > 0);
    if (!alive.length) break;
    // The player sends the best matchup still standing.
    const mine = alive.reduce((best, m) =>
      ratio(m, foe, foeHp) > ratio(best, foe, foeHp) ? m : best,
    );
    const r = ratio(mine, foe, foeHp);
    const chance = r ** 3 / (1 + r ** 3);
    const won = random() < chance;
    if (won) {
      hp.set(mine.id, Math.max(0.05, hp.get(mine.id)! - (1 - chance) * 0.9 - 0.05));
      knockouts.set(mine.id, (knockouts.get(mine.id) ?? 0) + 1);
      foeIndex++;
      foeHp = 1;
    } else {
      foeHp = Math.max(0.05, foeHp - chance * 0.9 - 0.05);
      hp.set(mine.id, 0);
    }
    duels.push({
      mine: mine.id,
      theirs: foe.id,
      won,
      hit: won ? attack(mine, foe) : attack(foe, mine),
      mineHp: hp.get(mine.id)!,
      theirsHp: won ? 0 : foeHp,
    });
  }
  const mvp = [...knockouts].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { trainer, stage, index, won: foeIndex >= foes.length, duels, mvp };
}

/**
 * Fine-tuning per region, from simulations (always picking the strongest offer): about 20% of
 * good drafts become Pokémon Master in every region; in the mega region (HARD MODE) about 5%
 * beat Blue, and about a third of those beat Red.
 */
export const REGION_TUNING: Partial<Record<CareerRegion, number>> = {
  kanto: 0.98,
  johto: 0.93,
  hoenn: 0.95,
  sinnoh: 0.98,
  unova: 1.07,
  kalos: 1.03,
  alola: 0.95,
  galar: 1.03,
  paldea: 1.01,
  nacional: 1.045,
};

/**
 * Regions whose Pokémon are stronger on average (Paldea and its Paradox Pokémon) get tougher
 * opponents, so every region is about as hard; the National "mega region" is harder.
 */
function regionScale(data: GamesIndex, region: CareerRegion) {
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

/** The whole journey, until the champion or the first lost battle. */
export function simulate(data: GamesIndex, team: GameMon[], region: CareerRegion, seed: string) {
  const league = leagueFor(region, seed);
  const scale = regionScale(data, region);
  const random = seededRandom(`jornada:${seed}:${team.map((m) => m.id).join('-')}`);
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
): Battle | null {
  const master = LEAGUES[region].master;
  if (!master) return null;
  const random = seededRandom(`monte-prateado:${seed}:${team.map((m) => m.id).join('-')}`);
  const factor = MASTER_STRENGTH * regionScale(data, region);
  return battle(team, master, 'master', 0, factor, data.byId, random);
}
