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

/**
 * The tournament's 16: the champions of every region (and Red, the first one) plus two of the
 * most famous Elite Four members. Whoever is in the game's leagues brings the same team as
 * there (Hard mode, 6 Pokémon, ace last); the rest bring their champion team from their own
 * game (Iris: Black 2/White 2; Nemona: Scarlet/Violet final battle, with Skeledirge; Kieran:
 * The Indigo Disk, BB League).
 */
export const MADNESS_TRAINERS: Trainer[] = [
  { name: 'Red', team: [196, 143, 3, 6, 9, 25] },
  { name: 'Blue', team: [18, 65, 112, 103, 130, 6] },
  { name: 'Lance', team: [130, 149, 142, 6, 149, 149] },
  { name: 'Steven', team: [227, 344, 306, 346, 348, 376] },
  { name: 'Wallace', team: [319, 365, 272, 260, 121, 350] },
  { name: 'Cynthia', team: [442, 407, 468, 448, 350, 445] },
  { name: 'Alder', team: [617, 626, 621, 584, 589, 637] },
  { name: 'Iris', team: [635, 621, 567, 306, 131, 612] },
  { name: 'Diantha', team: [701, 699, 697, 706, 711, 282] },
  { name: 'Hau', team: [26, 136, 128, 715, 740, 730] },
  { name: 'Leon', team: [681, 887, 612, 464, 812, 6] },
  { name: 'Geeta', team: [956, 673, 976, 713, 983, 970] },
  { name: 'Nemona', team: [745, 923, 968, 706, 982, 911] },
  { name: 'Kieran', team: [186, 149, 861, 474, 727, 1019] },
  { name: 'Karen', team: [197, 45, 94, 198, 248, 229] },
  { name: 'Agatha', team: [42, 93, 24, 94, 623, 94] },
];

/**
 * About 2 offers in 3 are special: legendary or mythical, Paradox/Ultra Beast, pseudo-legendary
 * (Dragonite, Tyranitar, Garchomp…) or Mega; everyday Pokémon are only about 1 in 3.
 */
export const MADNESS_SHARES: RareShares = {
  legendary: 0.24,
  mega: 0.12,
  paradox: 0.15,
  pseudo: 0.14,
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
export const MADNESS_STRENGTH = 1.33;
const roundFactor = (round: number) => MADNESS_STRENGTH * (1 + 0.05 * round);

/** One match of the bracket; the player is `null`. */
export interface MadnessMatch {
  a: Trainer | null;
  b: Trainer | null;
  winner: Trainer | null;
}

export interface MadnessResult {
  /** The bracket, round by round (8, 4, 2 and 1 matches), to the end. */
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
 * trainer against trainer at equal strength. After the player's loss the tournament still goes
 * on to the end, so the bracket shows its champion.
 */
export function simulateMadness(
  data: GamesIndex,
  team: GameMon[],
  seed: string,
  /** Another source of luck, to replay the same bracket many times (the best-team estimate). */
  luck?: string,
): MadnessResult {
  const random = seededRandom(luck ?? `madness:${seed}:${team.map((m) => m.id).join('-')}`);
  let field = madnessBracket(seed);
  const rounds: MadnessMatch[][] = [];
  const battles: Battle[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    const matches: MadnessMatch[] = [];
    for (let i = 0; i < field.length; i += 2) {
      const [a, b] = [field[i], field[i + 1]];
      if (a === null || b === null) {
        const foe = (a ?? b)!;
        const result = battle(team, foe, 'madness', round, roundFactor(round), data.byId, random);
        battles.push(result);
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
/** Open, or Arceus was beaten on this device before Madness existed (its result is kept). */
export function isMadnessOpen() {
  if (loadState<boolean>(MADNESS_KEY) === true) return true;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('adibdex-games:mestre:arceus:') && localStorage.getItem(key) === 'true')
        return true;
    }
  } catch {
    // Storage blocked: only the password opens it.
  }
  return false;
}
export const openMadness = () => saveState(MADNESS_KEY, true);
export const isMadnessPassword = (text: string) => normalizePassword(text) === MADNESS_PASSWORD;
