import type { GameMon, GamesIndex } from './data';
import { journeyLeague, simulate, TEAM_SIZE, type Mode } from './career';
import type { CareerRegion } from './career-data';
import { ROUNDS, simulateMadness } from './madness';

/*
 * "E se o motor escolhesse?": after the draft, the team the simulation itself would have built
 * from the very options the player saw, round by round, and how much stronger it is. Strength
 * here is the chance of finishing the journey (becoming Pokémon Master, or winning Madness),
 * estimated by replaying the same league many times with the same luck for every team, so that
 * two teams are compared on equal terms.
 */

/** Replays per estimate: enough to tell teams apart, quick enough for the phone. */
export const BEST_RUNS = 80;

export interface Journey {
  region: CareerRegion;
  seed: string;
  mode?: Mode;
  madness?: boolean;
}

export interface Estimate {
  /** Share (0 to 1) of the replays that finish the journey. */
  chance: number;
  /** Battles won on average, out of `battles` (how far the team goes even when it falls). */
  wins: number;
  battles: number;
}

/**
 * How a team does over `runs` replays of the journey's league, always with the same luck. A
 * generator that pauses every few replays, so the page never waits long for it.
 */
function* estimateSteps(
  data: GamesIndex,
  team: GameMon[],
  journey: Journey,
  runs: number,
): Generator<void, Estimate> {
  let finished = 0;
  let wins = 0;
  let battles = ROUNDS;
  if (!journey.madness) {
    const league = journeyLeague(data, journey.region, journey.seed, journey.mode ?? 'normal');
    battles = league.gyms.length + league.elite.length + 1;
  }
  for (let i = 0; i < runs; i++) {
    const luck = `melhor:${journey.seed}:${i}`;
    const played = journey.madness
      ? simulateMadness(data, team, journey.seed, luck).battles
      : simulate(data, team, journey.region, journey.seed, journey.mode, luck);
    const won = played.filter((b) => b.won).length;
    wins += won;
    if (won === battles) finished++;
    if (i % 8 === 7) yield;
  }
  return { chance: finished / runs, wins: wins / runs, battles };
}

/** The same, all at once. */
export function estimate(
  data: GamesIndex,
  team: GameMon[],
  journey: Journey,
  runs = BEST_RUNS,
): Estimate {
  return run(estimateSteps(data, team, journey, runs));
}

function run<T>(steps: Generator<void, T>): T {
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/** Finishing first; how far it goes decides between teams that (almost) never finish. */
const value = (e: Estimate) => e.chance + (0.05 * e.wins) / e.battles;

export interface BestTeam {
  /** The engine's team, one Pokémon per round, from that round's options. */
  team: GameMon[];
  best: Estimate;
  /** The player's team, with the same estimate. */
  mine: Estimate;
}

/**
 * The best team from the options of each round (`rounds[i]`: every Pokémon shown in round i,
 * new options included). It starts from the stronger of the player's team and the team of the
 * strongest offers (by base stats), then swaps one round at a time while that raises the chance,
 * so it is never worse than the player's team. A generator: it pauses after every estimate, so
 * the page can spread the work and stay responsive.
 */
export function* bestTeamSteps(
  data: GamesIndex,
  rounds: GameMon[][],
  picks: GameMon[],
  journey: Journey,
  runs = BEST_RUNS,
): Generator<void, BestTeam> {
  const cache = new Map<string, Estimate>();
  const key = (team: GameMon[]) => team.map((m) => m.id).join('-');
  function* chance(team: GameMon[]): Generator<void, Estimate> {
    if (!cache.has(key(team)))
      cache.set(key(team), yield* estimateSteps(data, team, journey, runs));
    return cache.get(key(team))!;
  }
  const mine = yield* chance(picks);

  const greedy: GameMon[] = [];
  rounds.forEach((options, round) => {
    const left = options.filter((m) => !greedy.some((g) => g.id === m.id));
    greedy.push(
      left.length ? left.reduce((best, m) => (m.bst > best.bst ? m : best)) : picks[round],
    );
  });
  let team = value(yield* chance(greedy)) > value(mine) ? greedy : picks;
  let best = yield* chance(team);

  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (let round = 0; round < TEAM_SIZE; round++) {
      for (const option of rounds[round] ?? []) {
        if (team.some((m) => m.id === option.id)) continue;
        const next = team.map((m, i) => (i === round ? option : m));
        const result = yield* chance(next);
        if (value(result) > value(best)) {
          team = next;
          best = result;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return { team, best, mine };
}

/** All at once (tests and tuning). */
export function bestTeam(...args: Parameters<typeof bestTeamSteps>): BestTeam {
  return run(bestTeamSteps(...args));
}
