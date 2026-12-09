import type { PokemonBasic } from '@/lib/pokemon/types';
import { textToCode } from '@/lib/team-code';
import type { TbPokemon } from '@/features/teambuilder/data';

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

/** Megas are never in the list: they come from holding the stone. */
type DexEntry = Pick<TbPokemon, 'id' | 'dexId'>;

/** The Team Builder entry of a Pokédex Pokémon in one game (Champions uses Showdown IDs). */
export function speciesInGame(
  dex: { pickable: DexEntry[] },
  pokemon: Pick<PokemonBasic, 'id' | 'name'>,
) {
  const options = dex.pickable.filter((p) => p.dexId === pokemon.id);
  return (options.find((p) => p.id === teamBuilderId(pokemon.name)) ?? options[0])?.id;
}

/**
 * Only the Pokémon the Team Builder accepts in the chosen game (regional Pokédex, encounters,
 * evolutions), so the team that opens there is the same team that was drawn.
 */
export function poolInGame<T extends Pick<PokemonBasic, 'id' | 'name'>>(
  pool: T[],
  dex: { pickable: DexEntry[] },
): T[] {
  const ids = new Set(dex.pickable.map((p) => p.dexId));
  return pool.filter((p) => ids.has(p.id));
}

/**
 * Team Builder link code for the team, species only. With a game, it opens in that game
 * (Champions is the competitive mode); without one, casual mode for any game.
 */
export function teamBuilderCode(
  team: Pick<PokemonBasic, 'id' | 'name'>[],
  game = '',
  dex?: { pickable: DexEntry[] },
): Promise<string> {
  const header = game === 'champions' ? ['1', 'vgc'] : ['c', game || 'all'];
  const species = team.map((p) => (dex && speciesInGame(dex, p)) || teamBuilderId(p.name));
  return textToCode([...header, ...species.map((id) => `${id},,,,,`)].join('~'));
}
