import type { GameMon } from './data';
import { rateTeam } from './career';

/*
 * "E se o motor escolhesse?": after the draft, the team with the best team rating that could be
 * built from the very options the player saw, one Pokémon per round.
 */

export interface BestTeam {
  /** The engine's team, one Pokémon per round, from that round's options. */
  team: GameMon[];
}

const bstSum = (team: GameMon[]) => team.reduce((sum, m) => sum + m.bst, 0);

/**
 * The best team from the options of each round (`rounds[i]`: every Pokémon shown in round i,
 * new options included): the highest team rating, then the highest base stat total, then the
 * one closest to the player's picks. Every combination is tried (a few thousand at most), so the
 * engine's rating is never below the player's.
 */
export function bestTeam(rounds: GameMon[][], picks: GameMon[]): BestTeam {
  let best: GameMon[] = picks;
  let bestKey = [rateTeam(picks).total, bstSum(picks), picks.length];
  const team: GameMon[] = [];
  const walk = (round: number) => {
    if (round === rounds.length) {
      const key = [
        rateTeam(team).total,
        bstSum(team),
        team.filter((m, i) => m.id === picks[i]?.id).length,
      ];
      const i = key.findIndex((value, k) => value !== bestKey[k]);
      if (i >= 0 && key[i] > bestKey[i]) {
        best = [...team];
        bestKey = key;
      }
      return;
    }
    for (const option of rounds[round]) {
      if (team.some((m) => m.id === option.id)) continue;
      team.push(option);
      walk(round + 1);
      team.pop();
    }
  };
  walk(0);
  return { team: best };
}
