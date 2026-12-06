import { localized } from '@/lib/language';
import type { GameMon, GamesIndex, Region } from './data';
import { REGIONS, REGION_LABELS } from './data';
import { seededRandom, shortDate } from './daily';

/*
 * Two games share this logic: "Quem é esse Pokémon?" guesses a species from its silhouette
 * (zooming out at each miss) and Dailymon from clues (each guess is compared with the answer:
 * types, region, stage, how it evolved, category, height, weight). Dailymon keeps the "dados" mode name and the
 * "quem-e" seeds and saved keys it had when it was a mode of the first game.
 */

export type WhoMode = 'silhueta' | 'dados';
export type Scope = 'nacional' | Region;

/** Each miss zooms out; the first level still shows an edge of the shape, never just its middle. */
export const SILHOUETTE_ZOOM = [3.2, 2.4, 1.8, 1.35, 1];
export const MAX_TRIES: Record<WhoMode, number> = { silhueta: SILHOUETTE_ZOOM.length, dados: 8 };

/** Silhouettes use species only; Dailymon also has regional forms (in their form's region). */
export function poolFor(data: GamesIndex, scope: Scope, mode: WhoMode = 'silhueta') {
  const list = mode === 'dados' ? data.pokemon : data.species;
  return list.filter((m) => scope === 'nacional' || m.region === scope);
}

/** Silhouettes only use the better known 60% of the Pokédex: a shape alone must be fair. */
function candidates(data: GamesIndex, mode: WhoMode, scope: Scope) {
  const pool = poolFor(data, scope, mode);
  if (mode !== 'silhueta') return pool;
  const sorted = [...pool].sort((a, b) => b.fame - a.fame || a.id - b.id);
  return sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.6)));
}

/** The daily answer: the same for everyone; the silhouette prefers Pokémon people know. */
export function dailyTarget(data: GamesIndex, mode: WhoMode, scope: Scope, day: string) {
  const list = candidates(data, mode, scope);
  const random = seededRandom(`quem-e:${day}:${mode}:${scope}`);
  return list[Math.floor(random() * list.length)];
}

export function randomTarget(data: GamesIndex, mode: WhoMode, scope: Scope) {
  const list = candidates(data, mode, scope);
  return list[Math.floor(Math.random() * list.length)];
}

/** Where the silhouette zoom starts: near the middle, never on the empty corners. */
/** Where to zoom when the image cannot be read: near the top, where heads usually are. */
export function zoomOrigin(target: GameMon, seed: string) {
  const random = seededRandom(`zoom:${seed}:${target.id}`);
  return { x: 30 + random() * 40, y: 22 + random() * 18 };
}

/**
 * A point on the outline of the shape (opaque pixel next to a transparent one), in percent.
 * Zooming around it always shows part of the shape and part of the background. Prefers the
 * upper part of the shape, where heads, ears and horns make it recognizable.
 */
export function edgePoint(alpha: ArrayLike<number>, size: number, random: () => number) {
  const opaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < size && y < size && alpha[y * size + x] > 60;
  const edges: [number, number][] = [];
  let top = size;
  let bottom = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!opaque(x, y)) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      if (!opaque(x - 1, y) || !opaque(x + 1, y) || !opaque(x, y - 1) || !opaque(x, y + 1))
        edges.push([x, y]);
    }
  if (!edges.length) return null;
  const upper = edges.filter(([, y]) => y <= top + (bottom - top) * 0.55);
  const pool = upper.length ? upper : edges;
  const [x, y] = pool[Math.floor(random() * pool.length)];
  return { x: ((x + 0.5) / size) * 100, y: ((y + 0.5) / size) * 100 };
}

export type Verdict = 'match' | 'close' | 'miss' | 'higher' | 'lower';
export interface Comparison {
  key: 'type1' | 'type2' | 'region' | 'stage' | 'evolution' | 'category' | 'height' | 'weight';
  value: string | number | string[] | null;
  verdict: Verdict;
}

/** The roles a grid can ask about, most telling first: a Pokémon shows the first it has. */
export const CATEGORIES = [
  'legendary',
  'mythical',
  'ultra-beast',
  'paradox',
  'pseudo',
  'starter',
  'fossil',
  'baby',
] as const;
export type Category = (typeof CATEGORIES)[number] | 'common';
export const categoryOf = (mon: GameMon): Category =>
  CATEGORIES.find((c) => mon.flags.includes(c)) ?? 'common';

const numeric = (guess: number, answer: number): Verdict =>
  guess === answer ? 'match' : answer > guess ? 'higher' : 'lower';

/** Same ways of evolving: match; some in common (Leafeon: level and stone): close. */
function sameMethods(guess: string[], answer: string[]): Verdict {
  if (guess.length === answer.length && guess.every((m) => answer.includes(m))) return 'match';
  return guess.some((m) => answer.includes(m)) ? 'close' : 'miss';
}

/** Each guessed attribute against the answer; "close" = the type is in the other slot. */
export function compare(guess: GameMon, answer: GameMon): Comparison[] {
  const [g1, g2 = null] = guess.types;
  const [a1, a2 = null] = answer.types;
  const category = categoryOf(guess);
  return [
    { key: 'type1', value: g1, verdict: g1 === a1 ? 'match' : g1 === a2 ? 'close' : 'miss' },
    {
      key: 'type2',
      value: g2,
      verdict: g2 === a2 ? 'match' : g2 && g2 === a1 ? 'close' : 'miss',
    },
    {
      key: 'region',
      value: guess.region,
      verdict:
        guess.region === answer.region
          ? 'match'
          : REGIONS.indexOf(answer.region) > REGIONS.indexOf(guess.region)
            ? 'higher'
            : 'lower',
    },
    { key: 'stage', value: guess.stage, verdict: numeric(guess.stage, answer.stage) },
    {
      key: 'evolution',
      value: guess.evolvedBy,
      verdict: sameMethods(guess.evolvedBy, answer.evolvedBy),
    },
    {
      key: 'category',
      value: category,
      verdict: category === categoryOf(answer) ? 'match' : 'miss',
    },
    { key: 'height', value: guess.height, verdict: numeric(guess.height, answer.height) },
    { key: 'weight', value: guess.weight, verdict: numeric(guess.weight, answer.weight) },
  ];
}

/** The result to paste elsewhere: game, date, Pokédex, one square per guess and the link. */
export function shareText({
  mode,
  day,
  scope,
  guesses,
  target,
  won,
}: {
  mode: WhoMode;
  day: string;
  scope: Scope;
  guesses: number[];
  target: number;
  won: boolean;
}) {
  const tries = MAX_TRIES[mode];
  const marks = guesses.map((id) => (id === target ? '🟩' : '🟥')).join('');
  const where = scope === 'nacional' ? 'Nacional' : REGION_LABELS[scope];
  const [title, path] =
    mode === 'silhueta'
      ? [localized('Quem é esse Pokémon?', "Who's that Pokémon?"), 'quem-e-esse-pokemon']
      : ['Dailymon', 'dailymon'];
  const score = won ? `${guesses.length}/${tries}` : `X/${tries}`;
  return `${title} ${shortDate(day)} · ${where}\n${marks} ${score}\nadibdex.com/jogos/${path}`;
}
