import { describe, expect, it } from 'vitest';
import { codeToText } from '@/lib/team-code';
import { seededRandom } from './daily';
import { drawSlots, emptySlots, poolInGame, speciesInGame, teamBuilderCode } from './randomizer';

const mon = (id: number, baseId = id) => ({ id, baseId });
type Mon = ReturnType<typeof mon>;
const pool = Array.from({ length: 40 }, (_, i) => mon(i + 1));
const all = [0, 1, 2, 3, 4, 5];

describe('Randomizer', () => {
  it('draws six different species into the empty slots', () => {
    const regional = [mon(37), mon(10103, 37), mon(38), mon(10104, 38)];
    for (let seed = 0; seed < 50; seed++) {
      const team = drawSlots(
        [...pool, ...regional],
        emptySlots<Mon>(),
        all,
        seededRandom(`s${seed}`),
      );
      expect(team.every(Boolean)).toBe(true);
      expect(new Set(team.map((p) => p!.baseId)).size).toBe(6);
    }
    const few = drawSlots(regional, emptySlots<Mon>(), all, seededRandom('x'));
    expect(few.filter(Boolean).map((p) => p!.baseId)).toEqual(expect.arrayContaining([37, 38]));
    expect(few.filter(Boolean)).toHaveLength(2);
  });

  it('draws one slot at a time, with each slot following the pool of its own draw', () => {
    let team = drawSlots(pool.slice(0, 10), emptySlots<Mon>(), [0], seededRandom('a'));
    expect(team.filter(Boolean)).toHaveLength(1);
    expect(team[0]!.id).toBeLessThanOrEqual(10);
    team = drawSlots(pool.slice(30), team, [1], seededRandom('b'));
    expect(team[1]!.id).toBeGreaterThan(30);
    expect(team[0]!.id).toBeLessThanOrEqual(10);
    expect(team.slice(2).every((p) => p === null)).toBe(true);
  });

  it('redraws a slot with someone else and leaves the other slots alone', () => {
    const team = drawSlots(pool, emptySlots<Mon>(), all, seededRandom('c'));
    const next = drawSlots(pool, team, [2], seededRandom('d'));
    expect(next[2]).not.toBe(team[2]);
    expect(next.filter((_, i) => i !== 2)).toEqual(team.filter((_, i) => i !== 2));
    expect(drawSlots([], team, [2])).toEqual(team);
  });

  it('opens in the casual Team Builder for any game', async () => {
    const code = await teamBuilderCode([
      { id: 10100, name: 'raichu-alola' },
      { id: 122, name: 'mr-mime' },
    ]);
    expect(await codeToText(code)).toBe('c~all~raichualola,,,,,~mrmime,,,,,');
  });

  it('keeps the game: only what the Team Builder accepts there, with its own IDs', async () => {
    const dex = {
      pickable: [
        { id: 'pikachu', dexId: 25 },
        { id: 'pyroar', dexId: 668 },
        { id: 'rotomwash', dexId: 479 },
        { id: 'rotom', dexId: 479 },
      ],
    };
    const team = [
      { id: 25, name: 'pikachu' },
      { id: 668, name: 'pyroar-male' },
      { id: 479, name: 'rotom' },
      { id: 1, name: 'bulbasaur' },
    ];
    expect(poolInGame(team, dex).map((p) => p.id)).toEqual([25, 668, 479]);
    expect(speciesInGame(dex, team[2])).toBe('rotom');
    const fits = team.slice(0, 3);
    expect(await codeToText(await teamBuilderCode(fits, 'champions', dex))).toBe(
      '1~vgc~pikachu,,,,,~pyroar,,,,,~rotom,,,,,',
    );
    expect(await codeToText(await teamBuilderCode(fits.slice(0, 1), 'x-y', dex))).toBe(
      'c~x-y~pikachu,,,,,',
    );
  });
});
