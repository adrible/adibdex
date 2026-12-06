import type { GameMon, GamesIndex } from './data';
import { loadState, saveState, seededRandom } from './daily';
import type { League, Trainer } from './career-data';
import { battle, careerPool, offers, TEAM_SIZE, type Battle, type RareShares } from './career';
import { normalizePassword } from './hard-progress';

/*
 * Mestre Pokémon MADNESS: the secret challenge after Arceus. A draft where legendaries, Megas
 * and Paradox Pokémon show up all the time, then a knockout tournament against 15 of the
 * strongest trainers of the games (lose once and it is over).
 */

/** The strongest trainers, with a team of 6 from the games (ace last). */
export const MADNESS_TRAINERS: Trainer[] = [
  // Pokémon World Tournament, Champions tournament (Black 2/White 2).
  { name: 'Blue', team: [142, 103, 130, 65, 59, 68] },
  { name: 'Lance', team: [373, 230, 635, 612, 330, 149] },
  { name: 'Steven', team: [306, 530, 567, 346, 348, 376] },
  { name: 'Wallace', team: [319, 365, 272, 260, 121, 350] },
  { name: 'Cynthia', team: [442, 468, 448, 407, 471, 445] },
  { name: 'Alder', team: [534, 579, 553, 609, 628, 637] },
  // Red on Mt. Silver (HeartGold/SoulSilver).
  { name: 'Red', team: [196, 143, 3, 6, 9, 25] },
  // Champions and rivals of their own games.
  { name: 'Iris', team: [621, 567, 306, 131, 612, 635] },
  { name: 'Diantha', team: [701, 697, 699, 711, 706, 10051] },
  { name: 'Kukui', team: [745, 38, 628, 462, 143, 727] },
  { name: 'Leon', team: [681, 887, 612, 464, 812, 6] },
  { name: 'Geeta', team: [956, 673, 976, 713, 983, 970] },
  { name: 'Nemona', team: [745, 706, 982, 968, 908, 923] },
  { name: 'N', team: [565, 584, 567, 571, 601, 644] },
  { name: 'Volo', team: [442, 407, 468, 448, 445, 487] },
  { name: 'Kieran', team: [1019, 1018, 149, 727, 983, 1017] },
];

/**
 * About 4 offers in 10 are rare: legendary or mythical, Mega, Paradox/Ultra Beast or
 * pseudo-legendary (Dragonite, Tyranitar, Garchomp…).
 */
export const MADNESS_SHARES: RareShares = {
  legendary: 0.13,
  mega: 0.12,
  paradox: 0.08,
  pseudo: 0.07,
};

/** Every fully evolved Pokémon and every Mega, as in Magnara. */
export const madnessPool = (data: GamesIndex) => careerPool(data, 'nacional');

/** The three options of a round, with the rare groups much more common. */
export const madnessOffers = (pool: GameMon[], seed: string, round: number, taken: number[]) =>
  offers(pool, seed, round, 0, taken, MADNESS_SHARES);

export const ROUNDS = 4;
/**
 * How strong the trainers play against the player, from simulations (always keeping the
 * strongest offer): about 10% of drafts win the tournament. Each round is a bit harder.
 */
export const MADNESS_STRENGTH = 1.22;
const roundFactor = (round: number) => MADNESS_STRENGTH * (1 + 0.05 * round);

/** One match of the bracket; the player is `null`. */
export interface MadnessMatch {
  a: Trainer | null;
  b: Trainer | null;
  winner: Trainer | null;
}

export interface MadnessResult {
  /** The bracket, round by round (8, 4, 2 and 1 matches), as far as it was played. */
  rounds: MadnessMatch[][];
  /** The player's battles, one per round reached. */
  battles: Battle[];
  champion: boolean;
}

/** The 16 places of the bracket: the player takes the place of one trainer, by the seed. */
export function madnessBracket(seed: string): (Trainer | null)[] {
  const random = seededRandom(`madness:chave:${seed}`);
  const slots: (Trainer | null)[] = [...MADNESS_TRAINERS];
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  slots[Math.floor(random() * slots.length)] = null;
  return slots;
}

const monsOf = (trainer: Trainer, byId: Map<number, GameMon>) =>
  trainer.team.map((id) => byId.get(id)).filter(Boolean) as GameMon[];

/**
 * The whole tournament: the player's matches like any battle of the journey, the others
 * trainer against trainer at equal strength. Stops after the player's first loss, but the
 * rest of that round is still played, so the bracket shows who went on.
 */
export function simulateMadness(data: GamesIndex, team: GameMon[], seed: string): MadnessResult {
  const random = seededRandom(`madness:${seed}:${team.map((m) => m.id).join('-')}`);
  let field = madnessBracket(seed);
  const rounds: MadnessMatch[][] = [];
  const battles: Battle[] = [];
  let alive = true;
  for (let round = 0; round < ROUNDS && alive; round++) {
    const matches: MadnessMatch[] = [];
    for (let i = 0; i < field.length; i += 2) {
      const [a, b] = [field[i], field[i + 1]];
      if (a === null || b === null) {
        const foe = (a ?? b)!;
        const result = battle(team, foe, 'madness', round, roundFactor(round), data.byId, random);
        battles.push(result);
        if (!result.won) alive = false;
        matches.push({ a, b, winner: result.won ? null : foe });
      } else {
        const result = battle(monsOf(a, data.byId), b, 'madness', round, 1, data.byId, random);
        matches.push({ a, b, winner: result.won ? a : b });
      }
    }
    rounds.push(matches);
    field = matches.map((m) => m.winner);
  }
  const last = battles[battles.length - 1];
  return { rounds, battles, champion: battles.length === ROUNDS && last.won };
}

/** A league-shaped stand-in for the screens that expect one: no gyms, the final's opponent. */
export function madnessLeague(result: MadnessResult): League {
  const final = result.battles[result.battles.length - 1]?.trainer ?? MADNESS_TRAINERS[0];
  return { gyms: [], eliteTitle: '', elite: [], champion: final };
}

/** Share of greedy drafts (always the strongest offer) that win the tournament. */
export function madnessRate(data: GamesIndex, runs: number) {
  const pool = madnessPool(data);
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const seed = `sim-madness-${i}`;
    const picks: GameMon[] = [];
    for (let round = 0; round < TEAM_SIZE; round++) {
      const options = madnessOffers(
        pool,
        seed,
        round,
        picks.map((m) => m.id),
      );
      picks.push(options.reduce((best, m) => (m.bst > best.bst ? m : best)));
    }
    if (simulateMadness(data, picks, seed).champion) wins++;
  }
  return wins / runs;
}

/** Madness opens by beating Arceus (on this device) or with its password. */
export const MADNESS_KEY = 'mestre:madness:liberado';
export const MADNESS_PASSWORD = 'ARCEUS';
export const isMadnessOpen = () => loadState<boolean>(MADNESS_KEY) === true;
export const openMadness = () => saveState(MADNESS_KEY, true);
export const isMadnessPassword = (text: string) => normalizePassword(text) === MADNESS_PASSWORD;
