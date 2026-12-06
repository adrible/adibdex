import type { PokemonBasic } from '@/lib/pokemon/types';
import { textToCode } from '@/lib/team-code';

export const RANDOM_TEAM_SIZE = 6;

type Mon = Pick<PokemonBasic, 'id' | 'baseId'>;
/** The six slots of the team; empty until something is drawn there. */
export type Slots<T> = (T | null)[];

const speciesOf = (pokemon: Mon) => pokemon.baseId ?? pokemon.id;

export const emptySlots = <T>(): Slots<T> => Array.from({ length: RANDOM_TEAM_SIZE }, () => null);

/**
 * Draws a new Pokémon from the pool into each target slot, one species per team (Vulpix and
 * Alolan Vulpix never come together). A redrawn slot gets someone else when the pool allows;
 * a slot with nothing left to draw keeps what it had.
 */
export function drawSlots<T extends Mon>(
  pool: T[],
  slots: Slots<T>,
  targets: number[],
  random: () => number = Math.random,
): Slots<T> {
  const next = [...slots];
  const taken = new Set(
    next.flatMap((pokemon, i) => (pokemon && !targets.includes(i) ? [speciesOf(pokemon)] : [])),
  );
  for (const i of targets) {
    const current = next[i];
    const free = pool.filter((p) => !taken.has(speciesOf(p)));
    const fresh = current ? free.filter((p) => speciesOf(p) !== speciesOf(current)) : free;
    const options = fresh.length ? fresh : free;
    if (options.length) next[i] = options[Math.floor(random() * options.length)];
    if (next[i]) taken.add(speciesOf(next[i]!));
  }
  return next;
}

/** Same IDs as the casual Team Builder ("raichu-alola" → "raichualola"). */
const teamBuilderId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Team Builder link code for the team: casual mode, any game, species only. */
export function teamBuilderCode(team: Pick<PokemonBasic, 'name'>[]): Promise<string> {
  return textToCode(['c', 'all', ...team.map((p) => `${teamBuilderId(p.name)},,,,,`)].join('~'));
}
