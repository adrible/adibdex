import { describe, expect, it } from 'vitest';
import { codeToText } from '@/lib/team-code';
import { seededRandom } from './daily';
import { RANDOM_TEAM_SIZE, randomTeam, teamBuilderCode } from './randomizer';

const mon = (id: number, baseId = id) => ({ id, baseId });
const pool = Array.from({ length: 40 }, (_, i) => mon(i + 1));

describe('Randomizer', () => {
  it('draws six different species from the pool', () => {
    const regional = [mon(37), mon(10103, 37), mon(38), mon(10104, 38)];
    for (let seed = 0; seed < 50; seed++) {
      const team = randomTeam([...pool, ...regional], [], new Set(), seededRandom(`s${seed}`));
      expect(team).toHaveLength(RANDOM_TEAM_SIZE);
      expect(new Set(team.map((p) => p.baseId)).size).toBe(RANDOM_TEAM_SIZE);
    }
    const both = randomTeam(regional, [], new Set(), seededRandom('x'));
    expect(both.map((p) => p.baseId).sort()).toEqual([37, 38]);
  });

  it('keeps locked Pokémon in their slots and redraws the rest', () => {
    const current = pool.slice(0, 6);
    const locked = new Set([2, 5]);
    const next = randomTeam(pool, current, locked, seededRandom('lock'));
    expect(next).toHaveLength(6);
    expect(next[1]).toBe(current[1]);
    expect(next[4]).toBe(current[4]);
    expect(next.filter((p) => p.id === 2 || p.id === 5)).toHaveLength(2);
  });

  it('makes a smaller team when few Pokémon fit, and none when nothing fits', () => {
    expect(randomTeam(pool.slice(0, 3))).toHaveLength(3);
    expect(randomTeam([])).toEqual([]);
  });

  it('opens in the casual Team Builder for any game', async () => {
    const code = await teamBuilderCode([{ name: 'raichu-alola' }, { name: 'mr-mime' }]);
    expect(await codeToText(code)).toBe('c~all~raichualola,,,,,~mrmime,,,,,');
  });
});
