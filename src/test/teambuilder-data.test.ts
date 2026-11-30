import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'));
const data = JSON.parse(readFileSync('public/data/teambuilder/champions.json', 'utf8'));
const catalogIds = new Set(catalog.entries.map((entry: { id: number }) => entry.id));

type TeamBuilderPokemon = {
  id: string;
  dexId: number;
  types: string[];
  stats: number[];
  abilities: string[];
  moves: string[];
  mega?: boolean;
  stone?: string;
};

describe('Team Builder data (Pokémon Champions)', () => {
  const pokemon: TeamBuilderPokemon[] = data.pokemon;

  it('has a full type chart', () => {
    expect(data.types).toHaveLength(18);
    for (const attack of data.types) expect(data.chart[attack]).toHaveLength(18);
    const at = (attack: string, defense: string) => data.chart[attack][data.types.indexOf(defense)];
    expect(at('Fire', 'Grass')).toBe(2);
    expect(at('Normal', 'Ghost')).toBe(0);
    expect(at('Water', 'Dragon')).toBe(0.5);
  });

  it('links every Pokémon to the AdibDex catalog and to known moves and abilities', () => {
    expect(pokemon.length).toBeGreaterThan(200);
    expect(new Set(pokemon.map((p) => p.id)).size).toBe(pokemon.length);
    for (const p of pokemon) {
      expect(catalogIds.has(p.dexId), p.id).toBe(true);
      expect(p.stats, p.id).toHaveLength(6);
      expect(
        p.types.every((type) => data.types.includes(type)),
        p.id,
      ).toBe(true);
      expect(p.moves.length, p.id).toBeGreaterThan(0);
      expect(
        p.moves.every((move) => data.moves[move]),
        p.id,
      ).toBe(true);
      expect(
        p.abilities.every((ability) => data.abilities[ability]),
        p.id,
      ).toBe(true);
    }
  });

  it('pairs every Mega with a legal Mega Stone', () => {
    const megas = pokemon.filter((p) => p.mega);
    expect(megas.length).toBeGreaterThan(0);
    for (const mega of megas)
      expect(data.items[mega.stone ?? '']?.mega, mega.id).toContain(mega.id);
  });

  it('describes what each ability does', () => {
    expect(data.abilities.intimidate.desc).toMatch(/Attack/);
    const casual = JSON.parse(readFileSync('public/data/teambuilder/casual.json', 'utf8'));
    expect(casual.abilities.levitate).toMatch(/Ground/);
  });

  it('keeps the Champions rules used by the stat calculator', () => {
    expect(data.rules).toMatchObject({ level: 50, statPoints: 66, maxStatPoints: 32 });
    expect(Object.values(data.moves).every((move) => (move as { pp: number }).pp <= 20)).toBe(true);
  });
});
