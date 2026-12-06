import type { PokemonBasic } from '@/lib/pokemon/types';
import { textToCode } from '@/lib/team-code';

export const RANDOM_TEAM_SIZE = 6;

const speciesOf = (pokemon: Pick<PokemonBasic, 'id' | 'baseId'>) => pokemon.baseId ?? pokemon.id;

/**
 * A random team from the pool. Locked slots keep their Pokémon; the others are drawn again,
 * one per species (Vulpix and Alolan Vulpix never come together). With fewer than six species
 * in the pool, the team is as big as the pool allows.
 */
export function randomTeam<T extends Pick<PokemonBasic, 'id' | 'baseId'>>(
  pool: T[],
  current: T[] = [],
  locked: ReadonlySet<number> = new Set(),
  random: () => number = Math.random,
): T[] {
  const kept = current.filter((pokemon) => locked.has(pokemon.id)).slice(0, RANDOM_TEAM_SIZE);
  const taken = new Set(kept.map(speciesOf));
  const candidates = pool.filter((pokemon) => !taken.has(speciesOf(pokemon)));
  const drawn: T[] = [];
  // Partial Fisher–Yates: shuffle only as far as needed, skipping species already in the team.
  for (let i = 0; i < candidates.length && kept.length + drawn.length < RANDOM_TEAM_SIZE; i++) {
    const j = i + Math.floor(random() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    const pick = candidates[i];
    if (taken.has(speciesOf(pick))) continue;
    taken.add(speciesOf(pick));
    drawn.push(pick);
  }
  // Locked Pokémon stay in their slots; new ones fill the rest in order.
  const team: T[] = [];
  for (const pokemon of current) {
    if (team.length === RANDOM_TEAM_SIZE) break;
    if (locked.has(pokemon.id)) team.push(pokemon);
    else if (drawn.length) team.push(drawn.shift()!);
  }
  return [...team, ...drawn].slice(0, RANDOM_TEAM_SIZE);
}

/** Same IDs as the casual Team Builder ("raichu-alola" → "raichualola"). */
const teamBuilderId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Team Builder link code for the team: casual mode, any game, species only. */
export function teamBuilderCode(team: Pick<PokemonBasic, 'name'>[]): Promise<string> {
  return textToCode(['c', 'all', ...team.map((p) => `${teamBuilderId(p.name)},,,,,`)].join('~'));
}
