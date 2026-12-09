import type { PokemonBasic } from '@/lib/pokemon/types';
import { HIDDEN_VERSION_GROUPS, TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import { searchTypeName } from '@/lib/pokemon-search';
import { pokemonName } from '@/lib/pokemon-name';

/** Shorter queries only match a move by its full name, so "char" style prefixes stay readable. */
export const MIN_MOVE_SEARCH_LENGTH = 4;

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[-_\s]+/g, ' ')
    .trim();
}

function matchesMoveQuery(move: string, query: string) {
  return query.length >= MIN_MOVE_SEARCH_LENGTH ? move.includes(query) : move === query;
}

/** A type matches only its full name, in Portuguese or English (e.g. "fantasma", "ghost"). */
function typeForQuery(query: string) {
  return Object.keys(TYPE_TRANSLATIONS).find(
    (type) => query === type || query === normalizeSearch(searchTypeName(type, 'pt')),
  );
}

/**
 * Lower ranks are better: name prefix or exact number, then partial number, partial name,
 * type, ability and learned move. Returns null when the Pokémon does not match.
 */
export function createPokemonSearchRank(search: string, game = '') {
  const query = normalizeSearch(search);
  if (!query) return () => 0;

  const normalized = new Map<string, string>();
  const label = (value: string) => {
    let result = normalized.get(value);
    if (result === undefined) {
      result = normalizeSearch(value);
      normalized.set(value, result);
    }
    return result;
  };
  const type = typeForQuery(query);

  return (pokemon: PokemonBasic): number | null => {
    // Both "charizard mega x" (the slug) and "mega charizard x" (the name shown) find it.
    const names = [label(pokemon.name), label(pokemonName(pokemon.name))];
    const number = String(pokemon.baseId ?? pokemon.id);
    if (names.some((name) => name.startsWith(query)) || number === query) return 0;
    if (number.includes(query) || String(pokemon.id).includes(query)) return 1;
    if (names.some((name) => name.includes(query))) return 2;
    if (type && pokemon.types.includes(type)) return 3;
    if (pokemon.abilities?.some((ability) => label(ability.name).includes(query))) return 4;
    if (
      pokemon.moves?.some(
        (move) =>
          matchesMoveQuery(label(move), query) &&
          (!game || pokemon.moveGames?.[move]?.includes(game)),
      )
    ) {
      return 5;
    }
    return null;
  };
}

export function createPokemonSearch(search: string, game = '') {
  const rank = createPokemonSearchRank(search, game);
  return (pokemon: PokemonBasic): boolean => rank(pokemon) !== null;
}

export function matchesPokemonSearch(pokemon: PokemonBasic, search: string, game = ''): boolean {
  return createPokemonSearch(search, game)(pokemon);
}

/** A separate row for each matching move prevents mixing up game availability. */
export function getMatchingMoveGames(pokemon: PokemonBasic, search: string, game = '') {
  const query = normalizeSearch(search);
  if (!query) return [];
  return (pokemon.moves ?? [])
    .filter((move) => matchesMoveQuery(normalizeSearch(move), query))
    .map((name) => ({
      name,
      games: (pokemon.moveGames?.[name] ?? []).filter((g) => !HIDDEN_VERSION_GROUPS.has(g)),
    }))
    .map((move) => ({ ...move, games: game ? move.games.filter((g) => g === game) : move.games }))
    .filter((move) => !game || move.games.length > 0);
}
