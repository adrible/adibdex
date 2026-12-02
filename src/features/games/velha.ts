import type { GameMon } from './data';
import { rarity, type Puzzle } from './sudomon';

/*
 * Sudomon tic-tac-toe: two players share a Sudomon grid and take turns claiming squares by
 * naming a Pokémon that fits the row and the column. Three in a row wins. When nobody can
 * (a "velha"), the rarer answers win: the sum of the rarity of each player's squares.
 */

export type Player = 0 | 1;

export interface Claim {
  id: number;
  player: Player;
}

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

/** The winning line, if a player has three in a row. */
export function winningLine(cells: (Claim | null)[]) {
  for (const line of LINES) {
    const [a, b, c] = line.map((i) => cells[i]);
    if (a && b && c && a.player === b.player && b.player === c.player)
      return { player: a.player, line };
  }
  return null;
}

/** No line can still be completed by either player. */
export function isBlocked(cells: (Claim | null)[]) {
  return LINES.every((line) => {
    const owners = new Set(line.map((i) => cells[i]?.player).filter((p) => p !== undefined));
    return owners.size === 2;
  });
}

/** Rarity of each player's squares, added up: the tie-breaker of a "velha". */
export function rarityTotals(
  cells: (Claim | null)[],
  puzzle: Puzzle,
  byId: Map<number, GameMon>,
): [number, number] {
  const totals: [number, number] = [0, 0];
  cells.forEach((claim, index) => {
    const mon = claim && byId.get(claim.id);
    if (!claim || !mon) return;
    totals[claim.player] += rarity(mon, puzzle.rows[Math.floor(index / 3)], puzzle.cols[index % 3]);
  });
  return totals;
}

export type Outcome =
  | { kind: 'line'; player: Player; line: number[] }
  | { kind: 'rarity'; player: Player; totals: [number, number] }
  | { kind: 'draw'; totals: [number, number] };

/** The result once the board is full, blocked or ended by the players; null while it goes on. */
export function outcome(
  cells: (Claim | null)[],
  puzzle: Puzzle,
  byId: Map<number, GameMon>,
  ended = false,
): Outcome | null {
  const won = winningLine(cells);
  if (won) return { kind: 'line', ...won };
  if (!ended && !cells.every(Boolean) && !isBlocked(cells)) return null;
  const totals = rarityTotals(cells, puzzle, byId);
  if (totals[0] === totals[1]) return { kind: 'draw', totals };
  return { kind: 'rarity', player: totals[0] > totals[1] ? 0 : 1, totals };
}
