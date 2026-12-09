import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { megaDisplayName, pokemonName } from './pokemon-name';

describe('pokemonName', () => {
  it('always writes Megas and Primals as "Mega Name X"', () => {
    expect(pokemonName('charizard-mega-x')).toBe('Mega Charizard X');
    expect(pokemonName('mewtwo-mega-y')).toBe('Mega Mewtwo Y');
    expect(pokemonName('absol-mega-z')).toBe('Mega Absol Z');
    expect(pokemonName('venusaur-mega')).toBe('Mega Venusaur');
    expect(pokemonName('groudon-primal')).toBe('Primal Groudon');
    expect(pokemonName('kyogre-primal')).toBe('Primal Kyogre');
    expect(pokemonName('meowstic-female-mega')).toBe('Mega Meowstic Female');
  });

  it('keeps other names as they were', () => {
    expect(pokemonName('bulbasaur')).toBe('Bulbasaur');
    expect(pokemonName('ho-oh')).toBe('Ho-Oh');
    expect(pokemonName('mr-mime')).toBe('Mr. Mime');
    expect(pokemonName('porygon-z')).toBe('Porygon Z');
    expect(pokemonName('yanmega')).toBe('Yanmega');
    expect(pokemonName('meganium')).toBe('Meganium');
    expect(megaDisplayName('charizard-gmax')).toBeNull();
  });

  it('leaves no Mega or Primal named the other way round in the data', () => {
    const catalog = JSON.parse(readFileSync('public/data/catalog.json', 'utf8')) as {
      entries: { name: string; category: string }[];
    };
    for (const entry of catalog.entries.filter((e) => e.category === 'mega'))
      expect(pokemonName(entry.name)).toMatch(/^(Mega|Primal) /);

    const champions = JSON.parse(
      readFileSync('public/data/teambuilder/champions.json', 'utf8'),
    ) as { pokemon: { name: string; mega?: boolean }[] };
    const backwards = champions.pokemon.filter((p) => / (Mega|Primal)( [XYZ])?$/.test(p.name));
    expect(backwards).toEqual([]);
    for (const p of champions.pokemon.filter((p) => p.mega)) expect(p.name).toMatch(/^Mega /);
  });
});
