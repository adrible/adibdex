import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CATCH_GAMES,
  DEFAULT_SITUATION,
  ballChances,
  catchChance,
  heavyBonus,
  levelBallMultiplier,
  maxHp,
  type Situation,
  type Target,
} from './catch';
import { readCatchSpecies, type NuzlockeData } from './data';
import {
  NUZLOCKE_GAMES,
  STARTER_PLACE,
  counts,
  decodeRun,
  encodeRun,
  isSurvivor,
  placeLabel,
  runToText,
  sortPlaces,
  textToRun,
  type NuzlockeRun,
} from './nuzlocke';

const gameOf = (id: string) => CATCH_GAMES.find((g) => g.id === id)!;
const species = readCatchSpecies(JSON.parse(readFileSync('public/data/extras/catch.json', 'utf8')));
const target = (id: number): Target => species.find((s) => s.id === id)!;
const at = (
  t: Target,
  level: number,
  hp: 'full' | 1,
  game: string,
  extra: Partial<Situation> = {},
) => {
  const max = maxHp(t.baseHp, level, gameOf(game).generation, t.id);
  return { ...DEFAULT_SITUATION, level, maxHp: max, hp: hp === 'full' ? max : 1, ...extra };
};

describe('catch data', () => {
  it('has every species with its catch rate', () => {
    expect(species).toHaveLength(1025);
    expect(target(150)).toMatchObject({ name: 'mewtwo', rate: 3, genderless: true });
    expect(target(19)).toMatchObject({ rate: 255, types: ['normal'] });
    expect(target(35).moonStone).toBe(true);
  });
});

describe('capture formulas', () => {
  const pikachu = target(25); // rate 190
  const mewtwo = target(150); // rate 3

  it('Master Ball always catches', () => {
    for (const game of CATCH_GAMES)
      expect(catchChance('master', game, mewtwo, at(mewtwo, 70, 'full', game.id))).toBe(1);
  });

  it('generation 1 uses the ball range and the HP factor', () => {
    const s = at(mewtwo, 70, 'full', 'red-blue');
    // R1 in 0..150 must not pass 3 (4 values), then R2 must not pass f.
    const f = Math.min(255, Math.floor(Math.floor((s.maxHp * 255) / 12) / Math.floor(s.hp / 4)));
    expect(catchChance('ultra', gameOf('red-blue'), mewtwo, s)).toBeCloseTo(
      (4 * ((f + 1) / 256)) / 151,
      10,
    );
    // Asleep: R1 below 25 catches outright.
    const asleep = { ...s, status: 'sleep' as const };
    expect(catchChance('poke', gameOf('red-blue'), mewtwo, asleep)).toBeGreaterThan(25 / 256);
  });

  it('generation 2 rolls once against a', () => {
    const rattata = target(19);
    const s = at(rattata, 5, 'full', 'gold-silver');
    // Full HP: a = floor(M * 255 / 3M) = 85.
    expect(catchChance('poke', gameOf('gold-silver'), rattata, s)).toBeCloseTo(86 / 256, 10);
    // Paralysis does not help (a known bug); sleep adds 10.
    expect(
      catchChance('poke', gameOf('gold-silver'), rattata, { ...s, status: 'paralysis' }),
    ).toBeCloseTo(86 / 256, 10);
    expect(
      catchChance('poke', gameOf('gold-silver'), rattata, { ...s, status: 'sleep' }),
    ).toBeCloseTo(96 / 256, 10);
    // The Moon Ball never works there.
    expect(
      catchChance(
        'moon',
        gameOf('gold-silver'),
        target(35),
        at(target(35), 10, 'full', 'gold-silver'),
      ),
    ).toBe(
      catchChance(
        'poke',
        gameOf('gold-silver'),
        target(35),
        at(target(35), 10, 'full', 'gold-silver'),
      ),
    );
  });

  it('generations 3 and 4 use four shake checks', () => {
    const bulbasaur = target(1); // rate 45
    const s = at(bulbasaur, 5, 'full', 'emerald');
    // a = 15, b = floor(1048560 / floor(sqrt(floor(sqrt(1114112))))) = 32767.
    expect(catchChance('poke', gameOf('emerald'), bulbasaur, s)).toBeCloseTo(
      (32767 / 65536) ** 4,
      10,
    );
  });

  it('lower HP and status raise the chance in every generation', () => {
    for (const game of CATCH_GAMES) {
      const full = catchChance('poke', game, pikachu, at(pikachu, 30, 'full', game.id));
      const low = catchChance('poke', game, pikachu, at(pikachu, 30, 1, game.id));
      const asleep = catchChance(
        'poke',
        game,
        pikachu,
        at(pikachu, 30, 1, game.id, { status: 'sleep' }),
      );
      expect(low).toBeGreaterThan(full);
      expect(asleep).toBeGreaterThanOrEqual(low);
    }
  });

  it('a rate of 255 or more is a sure catch from generation 3 on', () => {
    const caterpie = target(10);
    const s = at(caterpie, 2, 1, 'scarlet-violet', { status: 'sleep' });
    expect(catchChance('ultra', gameOf('scarlet-violet'), caterpie, s)).toBe(1);
  });

  it('modern games: shake checks and the low-level bonus', () => {
    const bulbasaur = target(1);
    const sv = gameOf('scarlet-violet');
    const swsh = gameOf('sword-shield');
    const level30 = catchChance(
      'poke',
      swsh,
      bulbasaur,
      at(bulbasaur, 30, 'full', swsh.id, { dex: '0-30' }),
    );
    // X = 15, four checks of floor(65536 / (255 / 15)^(3/16)) / 65536.
    expect(level30).toBeCloseTo((Math.floor(65536 / (255 / 15) ** (3 / 16)) / 65536) ** 4, 10);
    const level5 = catchChance(
      'poke',
      swsh,
      bulbasaur,
      at(bulbasaur, 5, 'full', swsh.id, { dex: '0-30' }),
    );
    expect(level5).toBeGreaterThan(level30);
    // Missing badges in Scarlet/Violet: ×0.8 each.
    const obeys = catchChance('poke', sv, bulbasaur, at(bulbasaur, 40, 'full', sv.id));
    const disobeys = catchChance(
      'poke',
      sv,
      bulbasaur,
      at(bulbasaur, 40, 'full', sv.id, { badgesMissing: 3 }),
    );
    expect(disobeys).toBeLessThan(obeys);
  });

  it('conditional balls only help when their condition holds', () => {
    const sv = gameOf('scarlet-violet');
    const magikarp = target(129);
    const s = at(magikarp, 40, 'full', sv.id);
    expect(catchChance('net', sv, magikarp, s)).toBeGreaterThan(
      catchChance('poke', sv, magikarp, s),
    );
    expect(catchChance('dusk', sv, magikarp, s)).toBe(catchChance('poke', sv, magikarp, s));
    expect(catchChance('dusk', sv, magikarp, { ...s, dark: true })).toBeGreaterThan(
      catchChance('poke', sv, magikarp, s),
    );
    expect(catchChance('quick', sv, magikarp, s)).toBeGreaterThan(
      catchChance('quick', sv, magikarp, { ...s, turn: 2 }),
    );
    expect(levelBallMultiplier(50, 10)).toBe(8);
    expect(levelBallMultiplier(11, 10)).toBe(2);
    expect(heavyBonus(4600, 7)).toBe(30);
    expect(heavyBonus(60, 4)).toBe(-20);
  });

  it('Ultra Beasts resist every ball but the Beast Ball', () => {
    const usum = gameOf('ultra-sun-ultra-moon');
    const nihilego = target(793);
    const s = at(nihilego, 55, 1, usum.id);
    expect(catchChance('beast', usum, nihilego, s)).toBeGreaterThan(
      catchChance('ultra', usum, nihilego, s) * 10,
    );
  });

  it('lists only the balls of the game, best first and Master Ball last', () => {
    const rows = ballChances(gameOf('red-blue'), pikachu, at(pikachu, 10, 'full', 'red-blue'));
    expect(rows.map((r) => r.ball).sort()).toEqual(['great', 'master', 'poke', 'safari', 'ultra']);
    expect(rows.at(-1)!.ball).toBe('master');
    for (let i = 1; i < rows.length - 1; i++)
      expect(rows[i - 1].chance).toBeGreaterThanOrEqual(rows[i].chance);
    expect(gameOf('scarlet-violet').balls).toContain('dream');
    expect(gameOf('emerald').balls).not.toContain('dusk');
  });
});

describe('Nuzlocke link', () => {
  const run: NuzlockeRun = {
    game: 'firered-leafgreen',
    entries: [
      { place: STARTER_PLACE, pokemon: 4, status: 'alive', nickname: 'Chama' },
      { place: 'Route 1', pokemon: 16, status: 'dead', nickname: '' },
      { place: 'Viridian Forest', pokemon: 0, status: 'missed', nickname: '' },
      { place: 'Presente, ~estranho', pokemon: 133, status: 'box', nickname: 'Vee,~' },
    ],
  };

  it('round-trips through the code, dropping the separators from typed text', async () => {
    const back = await decodeRun(await encodeRun(run));
    expect(back).toEqual({
      game: 'firered-leafgreen',
      entries: [
        run.entries[0],
        run.entries[1],
        run.entries[2],
        { place: 'Presente estranho', pokemon: 133, status: 'box', nickname: 'Vee' },
      ],
    });
    expect(runToText(run).startsWith('n1~firered-leafgreen~*starter,4,a,Chama~')).toBe(true);
  });

  it('rejects other codes and reads survivors and counts', () => {
    expect(textToRun('c~red-blue~pikachu,,,,,')).toBeNull();
    expect(run.entries.filter(isSurvivor).map((e) => e.pokemon)).toEqual([4, 133]);
    expect(counts(run)).toEqual({ alive: 1, box: 1, dead: 1, missed: 1 });
  });

  it('names and sorts places for each language', () => {
    expect(placeLabel('Route 22', true)).toBe('Rota 22');
    expect(placeLabel('Sea Route 19', true)).toBe('Rota Marítima 19');
    expect(placeLabel('Route 22', false)).toBe('Route 22');
    expect(
      sortPlaces([{ name: 'Viridian Forest' }, { name: 'Route 10' }, { name: 'Route 2' }]).map(
        (p) => p.name,
      ),
    ).toEqual(['Route 2', 'Route 10', 'Viridian Forest']);
  });

  it('has places for every game of the tracker', () => {
    const data = JSON.parse(
      readFileSync('public/data/extras/nuzlocke.json', 'utf8'),
    ) as NuzlockeData;
    for (const game of NUZLOCKE_GAMES) expect(data.games[game.id]?.length).toBeGreaterThan(30);
    const route1 = data.games['red-blue'].find((p) => p.name === 'Route 1')!;
    expect(route1.pokemon).toEqual(expect.arrayContaining([16, 19]));
  });
});
