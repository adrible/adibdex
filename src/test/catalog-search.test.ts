import { describe, expect, it } from 'vitest';
import {
  createPokemonSearchRank,
  getMatchingMoveGames,
  matchesPokemonSearch,
  normalizeSearch,
} from '@/features/catalog/search';
import type { PokemonBasic } from '@/lib/pokemon/types';

const pokemon: PokemonBasic = {
  id: 4,
  name: 'charmander',
  sprite: '',
  spriteShiny: '',
  types: ['fire'],
  moves: ['flamethrower', 'dragon-claw'],
  abilities: [
    { name: 'blaze', isHidden: false },
    { name: 'solar-power', isHidden: true },
  ],
};

describe('catalog search', () => {
  it.each([
    'flamethrower',
    'Dragon Claw',
    '  DRÁGON__CLAW ',
    'flame',
    'blaze',
    'BLAZE',
    'solar-power',
    'Solar Power',
    '  sólár__power  ',
    'solar',
    'char',
    '4',
    '   ',
  ])('matches %s across name, number, abilities and learned moves', (query) => {
    expect(matchesPokemonSearch(pokemon, query)).toBe(true);
  });
  it('rejects unmatched abilities and supports legacy entries without enrichment', () => {
    expect(matchesPokemonSearch(pokemon, 'levitate')).toBe(false);
    expect(matchesPokemonSearch({ ...pokemon, abilities: undefined }, 'solar')).toBe(false);
    expect(matchesPokemonSearch({ ...pokemon, abilities: [] }, 'blaze')).toBe(false);
  });
  it('does not infer moves for entries without learnset data', () => {
    expect(matchesPokemonSearch(pokemon, 'surf')).toBe(false);
    expect(matchesPokemonSearch({ ...pokemon, moves: undefined }, 'flamethrower')).toBe(false);
    expect(matchesPokemonSearch({ ...pokemon, moves: [] }, 'dragon claw')).toBe(false);
  });
  it('matches the searched attack in the selected game, not another attack from that game', () => {
    const entry = {
      ...pokemon,
      moves: ['surf', 'thunderbolt'],
      moveGames: { surf: ['yellow'], thunderbolt: ['red-blue', 'yellow'] },
    };
    expect(matchesPokemonSearch(entry, 'surf', 'red-blue')).toBe(false);
    expect(matchesPokemonSearch(entry, 'surf', 'yellow')).toBe(true);
    expect(matchesPokemonSearch(entry, 'surf')).toBe(true);
    expect(getMatchingMoveGames(entry, 'thunder', 'yellow')).toEqual([
      { name: 'thunderbolt', games: ['yellow'] },
    ]);
    expect(matchesPokemonSearch(entry, 'charmander', 'yellow')).toBe(true);
  });
  it('searches alternate forms by species number and normalizes their names', () => {
    const form = { ...pokemon, id: 10034, baseId: 6, name: 'charizard-mega-x' };
    expect(matchesPokemonSearch(form, '6')).toBe(true);
    expect(matchesPokemonSearch(form, 'charizard mega x')).toBe(true);
    expect(normalizeSearch('  SOLAR--Power  ')).toBe('solar power');
  });
  it('needs 4 letters to match part of a move, but finds short moves by their full name', () => {
    const entry = { ...pokemon, moves: ['cut', 'fury-cutter', 'charm'] };
    expect(matchesPokemonSearch({ ...entry, name: 'pidgey' }, 'cut')).toBe(true);
    expect(getMatchingMoveGames(entry, 'cut').map((move) => move.name)).toEqual(['cut']);
    expect(getMatchingMoveGames(entry, 'cutt').map((move) => move.name)).toEqual(['fury-cutter']);
    expect(matchesPokemonSearch({ ...entry, name: 'pidgey' }, 'cha')).toBe(false);
    expect(matchesPokemonSearch({ ...entry, name: 'pidgey' }, 'charm')).toBe(true);
  });
  it('matches a full type name in Portuguese or English', () => {
    expect(matchesPokemonSearch(pokemon, 'Fogo')).toBe(true);
    expect(matchesPokemonSearch(pokemon, 'fire')).toBe(true);
    expect(matchesPokemonSearch(pokemon, 'fog')).toBe(false);
    expect(matchesPokemonSearch(pokemon, 'água')).toBe(false);
  });
  it('ranks name and number matches ahead of type, ability and move matches', () => {
    const rank = createPokemonSearchRank('char');
    expect(rank(pokemon)).toBe(0);
    expect(rank({ ...pokemon, name: 'pidgey', moves: ['charm'] })).toBe(5);
    expect(rank({ ...pokemon, name: 'pidgey', moves: [] })).toBeNull();
    expect(createPokemonSearchRank('4')(pokemon)).toBe(0);
    expect(createPokemonSearchRank('fogo')({ ...pokemon, name: 'ponyta' })).toBe(3);
    expect(createPokemonSearchRank('blaze')({ ...pokemon, name: 'ponyta' })).toBe(4);
  });
});
