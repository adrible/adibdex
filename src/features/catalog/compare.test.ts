import { describe, expect, it } from 'vitest';
import { pokedexShades, statTotal, typeEdges, type ComparedPokemon } from './compare';

const mon = (id: number, name: string, types: string[], base = 80): ComparedPokemon => ({
  id,
  name,
  sprite: '',
  spriteShiny: '',
  types,
  abilities: [],
  stats: { hp: base, attack: base, defense: base, spAtk: base, spDef: base, speed: base },
  height: 10,
  weight: 100,
});

describe('compare', () => {
  it('sums the six base stats', () => {
    expect(statTotal(mon(1, 'a', ['normal'], 50))).toBe(300);
  });

  it('lists who hits whom for ×2 or more with their own types', () => {
    const charizard = mon(6, 'charizard', ['fire', 'flying']);
    const blastoise = mon(9, 'blastoise', ['water']);
    const venusaur = mon(3, 'venusaur', ['grass', 'poison']);
    const edges = typeEdges([charizard, blastoise, venusaur]).map(
      (e) => `${e.attacker.name}>${e.defender.name}×${e.multiplier}`,
    );
    expect(edges).toEqual([
      'charizard>venusaur×2',
      'blastoise>charizard×2',
      'venusaur>blastoise×2',
    ]);
  });

  it('names the type that hits and the type that is hit', () => {
    const venusaur = mon(3, 'venusaur', ['grass', 'poison']);
    const geodude = mon(74, 'geodude', ['rock', 'ground']);
    const [edge] = typeEdges([venusaur, geodude]);
    expect(edge).toMatchObject({ attackType: 'grass', defenderType: 'rock', multiplier: 4 });
  });

  it('gives each Pokémon a shade of its Pokédex colour, different for repeats', () => {
    const light = pokedexShades(['blue', 'green', 'blue', null], false);
    expect(light[0]).not.toBe(light[2]);
    expect(new Set(light).size).toBe(4);
    expect(pokedexShades(['blue'], true)[0]).not.toBe(light[0]);
  });

  it('reports ×4 when both defending types are weak', () => {
    const geodude = mon(74, 'geodude', ['rock', 'ground']);
    const vaporeon = mon(134, 'vaporeon', ['water']);
    expect(typeEdges([vaporeon, geodude])[0].multiplier).toBe(4);
  });
});
