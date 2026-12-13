import { readFileSync } from 'node:fs';
import { dexNumber, indexGames, monName, searchMons, type GameMon, type GamesData } from './data';
import { seededRandom, todayKey } from './daily';
import { MAX_GUESSES, answers, buildConditions, buildPuzzle, rarity } from './sudomon';
import { QUESTIONS, buildQuestions, meets, questionAnswers, questionRarity } from './pokrillion';
import { compare, dailyTarget, poolFor, edgePoint, shareText } from './whos-that';
import { restoreRound } from './useWhoRound';
import { isBlocked, outcome, winningLine, type Claim } from './velha';
import { LEAGUES, type CareerRegion, type League } from './career-data';
import {
  RARE_SHARE,
  TEAM_SIZE,
  careerPool,
  isMaster,
  journeyMvp,
  leagueFor,
  offers,
  ARCEUS,
  DITTO,
  battle,
  journeyLeague,
  pickFoe,
  rateTeam,
  rerollsFor,
  simulate,
  simulateArceus,
  simulateMaster,
  simulationRates,
} from './career';
import { HARD_TEAMS, hardTeam } from './career-hard';
import { battlesWon, bestTeam, compareReach } from './best-team';
import {
  HARD_ORDER,
  HARD_PASSWORDS,
  PERFECT_HASH,
  PERFECT_TEAM,
  isPerfectPassword,
  sha256,
  isHardOpen,
  normalizePassword,
  redeemPassword,
  unlockAfter,
  unlockedHard,
} from './hard-progress';
import {
  MADNESS_TRAINERS,
  isMadnessOpen,
  isMadnessPassword,
  madnessBracket,
  madnessOffers,
  madnessPool,
  madnessRate,
  simulateMadness,
} from './madness';

const data = indexGames(
  JSON.parse(readFileSync('public/data/games/pokemon.json', 'utf8')) as GamesData,
);
const byName = (name: string) => data.pokemon.find((p) => p.name === name)!;
const byForm = (name: string) => data.grid.find((p) => p.name === name)!;
const days = Array.from({ length: 40 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 1 + i));
  return d.toISOString().slice(0, 10);
});

describe('daily helpers', () => {
  it('uses the Brasília date and repeatable random numbers', () => {
    expect(todayKey(new Date('2026-12-01T02:30:00Z'))).toBe('2026-11-30');
    expect(todayKey(new Date('2026-12-01T03:30:00Z'))).toBe('2026-12-01');
    const a = seededRandom('x');
    const b = seededRandom('x');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('names and search', () => {
  it('shows names as players know them and finds them without punctuation', () => {
    expect(monName(byName('mr-mime'))).toBe('Mr. Mime');
    expect(monName(byName('mimikyu-disguised'))).toBe('Mimikyu');
    expect(monName(byName('raichu-alola'))).toBe('Raichu de Alola');
    expect(searchMons(data.species, 'mr mime')[0].name).toBe('mr-mime');
    expect(searchMons(data.species, 'flabebe')[0].name).toBe('flabebe');
    expect(searchMons(data.pokemon, 'raichu de alola')[0].name).toBe('raichu-alola');
    expect(searchMons(data.species, 'type null')[0].name).toBe('type-null');
  });
});

describe('Sudomon', () => {
  it('builds the same grid for the same day, with enough answers in every cell', () => {
    for (const mode of ['normal', 'hard'] as const)
      for (const day of days) {
        const puzzle = buildPuzzle(data, mode, day);
        expect(buildPuzzle(data, mode, day).rows.map((c) => c.id)).toEqual(
          puzzle.rows.map((c) => c.id),
        );
        const ids = [...puzzle.rows, ...puzzle.cols].map((c) => c.id);
        expect(new Set(ids).size).toBe(6);
        for (const row of puzzle.rows)
          for (const col of puzzle.cols) {
            const list = answers(data.grid, row, col);
            expect(list.length).toBeGreaterThanOrEqual(mode === 'normal' ? 4 : 2);
            if (mode === 'normal') expect(list.some((m) => m.fame >= 55)).toBe(true);
          }
        const hard = [...puzzle.rows, ...puzzle.cols].filter((c) => c.hard).length;
        if (mode === 'normal') expect(hard).toBe(0);
        else expect(hard).toBeGreaterThanOrEqual(3);
      }
    expect(MAX_GUESSES).toBe(9);
  });

  it('scores little known Pokémon and forgotten conditions as rarer', () => {
    const conditions = new Map(buildConditions(data).map((c) => [c.id, c]));
    const bug = conditions.get('type:bug')!;
    const rock = conditions.get('type:rock')!;
    const flying = conditions.get('type:flying')!;
    const fire = conditions.get('type:fire')!;
    expect(rarity(byName('kleavor'), bug, rock)).toBeGreaterThan(
      rarity(byName('charizard'), fire, flying),
    );
    // Charizard's main type is more obvious than its secondary one.
    const dragon = conditions.get('type:dragon')!;
    expect(rarity(byName('charizard'), flying, conditions.get('flag:starter')!)).toBeGreaterThan(
      rarity(byName('charizard'), fire, conditions.get('flag:starter')!),
    );
    expect(dragon.test(byName('charizard'))).toBe(false);
    for (const mon of data.pokemon) {
      const value = rarity(mon, fire, flying);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it('counts regional forms for their own region and hidden abilities', () => {
    const conditions = new Map(buildConditions(data).map((c) => [c.id, c]));
    expect(conditions.get('region:alola')!.test(byName('raichu-alola'))).toBe(true);
    expect(conditions.get('region:kanto')!.test(byName('raichu-alola'))).toBe(false);
    const solar = conditions.get('ability:solarpower');
    if (solar) expect(solar.test(byName('charizard'))).toBe(true);
  });
});

describe("Who's that Pokémon?", () => {
  it('picks one daily answer per mode and region, inside that region', () => {
    const a = dailyTarget(data, 'silhueta', 'johto', '2026-12-01');
    expect(dailyTarget(data, 'silhueta', 'johto', '2026-12-01').id).toBe(a.id);
    expect(a.region).toBe('johto');
  });

  it('compares a guess with the answer', () => {
    const result = Object.fromEntries(
      compare(byName('charmander'), byName('charizard')).map((c) => [c.key, c.verdict]),
    );
    expect(result).toMatchObject({
      type1: 'match',
      type2: 'miss',
      region: 'match',
      stage: 'higher',
      height: 'higher',
      weight: 'higher',
      evolution: 'miss',
      number: 'higher',
    });
    const swapped = Object.fromEntries(
      compare(byName('pidgey'), byName('charizard')).map((c) => [c.key, c.verdict]),
    );
    // Pidgey is Normal/Flying: Flying is Charizard's second type.
    expect(swapped.type2).toBe('match');
  });
});

describe('Pokrillion', () => {
  it('asks the same questions all day, from single conditions to hard pairs', () => {
    for (const day of days) {
      const questions = buildQuestions(data, day);
      expect(buildQuestions(data, day).map((q) => q.conditions.map((c) => c.id))).toEqual(
        questions.map((q) => q.conditions.map((c) => c.id)),
      );
      expect(questions).toHaveLength(QUESTIONS);
      expect(questions.slice(0, 2).every((q) => q.conditions.length === 1)).toBe(true);
      expect(questions.slice(2).every((q) => q.conditions.length === 2)).toBe(true);
      expect(questions.slice(4).every((q) => q.conditions.some((c) => c.hard))).toBe(true);
      const ids = questions.flatMap((q) => q.conditions.map((c) => c.id));
      expect(new Set(ids).size).toBe(ids.length);
      for (const q of questions) {
        const valid = questionAnswers(data.pokemon, q);
        expect(valid.length).toBeGreaterThanOrEqual(8);
        expect(valid.some((m) => m.fame >= 45)).toBe(true);
        expect(valid.every((m) => meets(q, m))).toBe(true);
        // Rarest first.
        expect(questionRarity(valid[0], q)).toBeGreaterThanOrEqual(
          questionRarity(valid[valid.length - 1], q),
        );
      }
    }
  });
});

describe('silhouette zoom', () => {
  it('zooms on the outline of the shape, not inside it', () => {
    // A filled 10 × 10 square in the middle of a 20 × 20 image.
    const size = 20;
    const alpha = Array.from({ length: size * size }, (_, i) => {
      const x = i % size;
      const y = Math.floor(i / size);
      return x >= 5 && x < 15 && y >= 5 && y < 15 ? 255 : 0;
    });
    for (let seed = 0; seed < 20; seed++) {
      const point = edgePoint(alpha, size, seededRandom(String(seed)))!;
      const x = Math.floor((point.x / 100) * size);
      const y = Math.floor((point.y / 100) * size);
      const onEdge = x === 5 || x === 14 || y === 5 || y === 14;
      expect(onEdge).toBe(true);
      // Upper part first (rows 5 to 9).
      expect(y).toBeLessThanOrEqual(10);
    }
    expect(edgePoint(new Array(size * size).fill(0), size, Math.random)).toBeNull();
  });
});

describe('Sudomon tic-tac-toe', () => {
  const puzzle = buildPuzzle(data, 'normal', 'velha:test');
  const fit = (index: number) =>
    answers(data.grid, puzzle.rows[Math.floor(index / 3)], puzzle.cols[index % 3]);
  const claim = (index: number, player: 0 | 1, pick: 'rarest' | 'common' = 'common'): Claim => {
    const list = fit(index);
    return { id: (pick === 'rarest' ? list[0] : list[list.length - 1]).id, player };
  };

  it('wins with three in a row', () => {
    const cells: (Claim | null)[] = Array(9).fill(null);
    cells[0] = claim(0, 0);
    cells[4] = claim(4, 0);
    expect(winningLine(cells)).toBeNull();
    cells[8] = claim(8, 0);
    expect(winningLine(cells)).toEqual({ player: 0, line: [0, 4, 8] });
    expect(outcome(cells, puzzle, data.byId)).toMatchObject({ kind: 'line', player: 0 });
  });

  it('breaks a tie ("velha") by the rarity of the answers', () => {
    // X O X / X O O / O X X: nobody has three in a row.
    const owners = [0, 1, 0, 0, 1, 1, 1, 0, 0] as const;
    const cells = owners.map((p, i) => claim(i, p, p === 1 ? 'rarest' : 'common'));
    expect(winningLine(cells)).toBeNull();
    expect(isBlocked(cells)).toBe(true);
    const result = outcome(cells, puzzle, data.byId);
    expect(result?.kind).toBe('rarity');
    if (result?.kind === 'rarity') {
      expect(result.player).toBe(1);
      expect(result.totals[1]).toBeGreaterThan(result.totals[0]);
    }
  });

  it('goes on while a line is still open', () => {
    const cells: (Claim | null)[] = Array(9).fill(null);
    cells[0] = claim(0, 0);
    cells[1] = claim(1, 1);
    expect(isBlocked(cells)).toBe(false);
    expect(outcome(cells, puzzle, data.byId)).toBeNull();
    expect(outcome(cells, puzzle, data.byId, true)?.kind).not.toBe('line');
  });
});

describe('Mestre Pokémon', () => {
  it('has every league Pokémon in the data', () => {
    for (const league of Object.values(LEAGUES))
      for (const trainer of [
        ...league.gyms,
        ...league.elite,
        league.champion,
        ...(league.master ? [league.master] : []),
      ])
        for (const id of trainer.team)
          expect(data.byId.has(id), `${trainer.name} ${id}`).toBe(true);
    expect(LEAGUES.nacional.gyms).toHaveLength(18);
    expect(new Set(LEAGUES.nacional.gyms.map((g) => g.type)).size).toBe(18);
  });

  it('offers Megas too, the same entries the grids use', () => {
    expect(data.megaForms.length).toBeGreaterThan(90);
    expect(data.pokemon.some((m) => m.flags.includes('mega-form'))).toBe(false);
    expect(data.megaForms.every((m) => data.grid.includes(m))).toBe(true);
    const kanto = careerPool(data, 'kanto');
    const charizardX = kanto.find((m) => m.id === 10034)!;
    expect(monName(charizardX)).toBe('Mega Charizard X');
    expect(charizardX.types).toEqual(['fire', 'dragon']);
    expect(charizardX.region).toBe('kanto');
    expect(data.byId.get(10034)).toBe(charizardX);
  });

  it('offers three repeatable options from the region', () => {
    const pool = careerPool(data, 'johto');
    const a = offers(pool, 'seed', 0, 0, []);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((m) => m.id)).size).toBe(3);
    expect(a.every((m) => m.region === 'johto')).toBe(true);
    expect(offers(pool, 'seed', 0, 0, []).map((m) => m.id)).toEqual(a.map((m) => m.id));
    expect(offers(pool, 'seed', 0, 1, []).map((m) => m.id)).not.toEqual(a.map((m) => m.id));
  });

  it('rates strong teams above weak ones and ends the journey at the first loss', () => {
    const strong = [445, 376, 448, 149, 248, 373].map((id) => data.byId.get(id)!);
    const weak = [10, 13, 129, 265, 401, 191].map((id) => data.byId.get(id)!);
    expect(strong).toHaveLength(TEAM_SIZE);
    expect(rateTeam(strong).total).toBeGreaterThan(rateTeam(weak).total + 30);

    const weakRun = simulate(data, weak, 'kanto', 'test');
    expect(weakRun[weakRun.length - 1].won).toBe(false);
    expect(weakRun.slice(0, -1).every((b) => b.won)).toBe(true);
    expect(isMaster(weakRun)).toBe(false);
    expect(simulate(data, weak, 'kanto', 'test')).toEqual(weakRun);

    // A pseudo-legendary team should usually go all the way.
    const masters = Array.from({ length: 20 }, (_, i) =>
      isMaster(simulate(data, strong, 'kanto', `run-${i}`)),
    ).filter(Boolean).length;
    expect(masters).toBeGreaterThanOrEqual(8);
  });
});

describe('Mestre Pokémon rarity and Mt. Silver', () => {
  it('keeps legendaries and Megas rare in any region', () => {
    for (const region of ['kanto', 'alola', 'nacional'] as const) {
      const pool = careerPool(data, region);
      let legendary = 0;
      let mega = 0;
      // Few rounds: enough to catch a broken weight, fast in the coverage run.
      const total = 800 * 3;
      for (let i = 0; i < 800; i++)
        for (const m of offers(pool, `rare-${i}`, 0, 0, [])) {
          if (m.flags.includes('mega-form')) mega++;
          else if (m.flags.includes('legendary') || m.flags.includes('mythical')) legendary++;
        }
      expect(legendary / total, region).toBeLessThan(RARE_SHARE.legendary * 2);
      expect(mega / total, region).toBeLessThan(RARE_SHARE.mega * 2);
    }
  });

  it('picks the journey MVP by knockouts, then fewer faints', () => {
    const duel = (mine: number, won: boolean) => ({
      mine,
      theirs: 1,
      won,
      hit: 1,
      mineHp: won ? 0.5 : 0,
      theirsHp: won ? 0 : 0.5,
    });
    const trainer = LEAGUES.kanto.gyms[0];
    const battles = [
      {
        trainer,
        stage: 'gym' as const,
        index: 0,
        won: true,
        duels: [duel(6, true), duel(9, true)],
      },
      {
        trainer,
        stage: 'gym' as const,
        index: 1,
        won: true,
        duels: [duel(6, false), duel(9, true)],
      },
    ];
    expect(journeyMvp(battles)).toEqual({ id: 9, knockouts: 2 });
    expect(journeyMvp([])).toBeNull();
  });

  it('rotates Magnara gym leaders by seed, keeping type and badge', () => {
    const a = leagueFor('nacional', 'seed-a');
    expect(leagueFor('nacional', 'seed-a')).toEqual(a);
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const league = leagueFor('nacional', `seed-${i}`);
      league.gyms.forEach((gym, j) => {
        expect(gym.type).toBe(LEAGUES.nacional.gyms[j].type);
        expect(gym.badge).toBe(LEAGUES.nacional.gyms[j].badge);
        for (const id of gym.team) expect(data.byId.has(id), `${gym.name} ${id}`).toBe(true);
        seen.add(gym.name);
      });
    }
    expect(seen.size).toBeGreaterThan(LEAGUES.nacional.gyms.length);
    expect(leagueFor('kanto', 'seed-a')).toBe(LEAGUES.kanto);
  });

  it('gives no new options in the mega region', () => {
    expect(rerollsFor('nacional')).toBe(0);
    expect(rerollsFor('kanto')).toBeGreaterThan(0);
  });

  it('has Blue as the mega champion and Red waiting on Mt. Silver', () => {
    expect(LEAGUES.nacional.champion.name).toBe('Blue');
    expect(LEAGUES.nacional.master?.name).toBe('Red');
    expect(LEAGUES.kanto.master).toBeUndefined();
    const team = [445, 376, 448, 149, 248, 373].map((id) => data.byId.get(id)!);
    const red = simulateMaster(data, team, 'nacional', 'test')!;
    expect(red.stage).toBe('master');
    expect(simulateMaster(data, team, 'nacional', 'test')).toEqual(red);
    expect(simulateMaster(data, team, 'kanto', 'test')).toBeNull();
    for (const duel of red.duels) {
      expect(duel.mineHp).toBeGreaterThanOrEqual(0);
      expect(duel.theirsHp).toBeLessThanOrEqual(1);
    }
  });
});

describe('Mestre Pokémon shinies', () => {
  it('come at about the set chance, rolled on each pick', async () => {
    const { rollShiny, SHINY_CHANCE } = await import('./career');
    const random = seededRandom('shiny-test');
    let shiny = 0;
    for (let i = 0; i < 20000; i++) if (rollShiny(random)) shiny++;
    expect(shiny / 20000).toBeGreaterThan(SHINY_CHANCE * 0.7);
    expect(shiny / 20000).toBeLessThan(SHINY_CHANCE * 1.3);
  });
});

describe('Quem é esse Pokémon? and Dailymon sharing', () => {
  const base = { day: '2026-12-05', scope: 'nacional' as const, guesses: [1, 25], target: 25 };
  it('silhouette keeps the old game name and link, no mode label', () => {
    const text = shareText({ ...base, mode: 'silhueta', won: true });
    expect(text).toMatch(/^Quem é esse Pokémon\?/);
    expect(text).toContain('🟥🟩 2/5');
    expect(text).toContain('adibdex.com/jogos/quem-e-esse-pokemon');
    expect(text).not.toMatch(/silhueta|pistas/);
  });
  it('clues are shared as Dailymon', () => {
    const text = shareText({ ...base, mode: 'dados', won: false, guesses: [1] });
    expect(text).toMatch(/^Dailymon /);
    expect(text).toContain('🟥 X/8');
    expect(text).toContain('adibdex.com/jogos/dailymon');
  });
  it('keeps a round saved today even if a release picks another daily answer', () => {
    const daily = dailyTarget(data, 'dados', 'nacional', '2026-12-05');
    const saved = { target: 456, guesses: [25], done: false, won: false };
    expect(restoreRound(saved, daily, data.byId)).toBe(saved);
    expect(restoreRound(null, daily, data.byId)).toEqual({
      target: daily.id,
      guesses: [],
      done: false,
      won: false,
    });
    expect(restoreRound({ ...saved, target: 99999 }, daily, data.byId).target).toBe(daily.id);
  });
});

describe('whole roster and evolution criteria', () => {
  const conditions = new Map(buildConditions(data).map((c) => [c.id, c]));
  const is = (id: string, name: string) => conditions.get(id)!.test(byForm(name));

  it('has species, regional forms, Megas, Primal forms and Gigantamax as grid answers', () => {
    expect(data.species).toHaveLength(1025);
    expect(data.grid.filter((m) => m.flags.includes('regional-form'))).toHaveLength(58);
    expect(data.grid.filter((m) => m.flags.includes('gmax-form')).length).toBeGreaterThan(30);
    expect(monName(byForm('charizard-mega-x'))).toBe('Mega Charizard X');
    expect(monName(byForm('charizard-gmax'))).toBe('Charizard Gigantamax');
    expect(monName(byForm('tatsugiri-curly-mega'))).toBe('Mega Tatsugiri (Curly)');
    expect(searchMons(data.grid, 'mega charizard x')[0].name).toBe('charizard-mega-x');
    expect(searchMons(data.grid, 'charizard gigantamax')[0].name).toBe('charizard-gmax');
    // A form keeps its base Pokémon's region and roles, with its own types.
    expect(byForm('ampharos-mega').types).toEqual(['electric', 'dragon']);
    expect(byForm('ampharos-mega').region).toBe('johto');
    expect(byForm('kyogre-primal').flags).toContain('legendary');
  });

  it('counts only Mega Evolutions as Mega, never Primal forms', () => {
    expect(is('mega', 'charizard-mega-x')).toBe(true);
    expect(is('mega', 'kyogre-primal')).toBe(false);
    expect(is('mega', 'charizard')).toBe(false);
    expect(is('gmax', 'charizard-gmax')).toBe(true);
    expect(is('gmax', 'charizard')).toBe(false);
    expect(is('type:dragon', 'charizard-mega-x')).toBe(true);
  });

  it('gives regional-only evolutions to the regional form', () => {
    for (const name of ['farfetchd', 'corsola', 'qwilfish']) {
      expect(byForm(name).evolves, name).toBe(false);
      expect(is('stage:single', name), name).toBe(true);
    }
    expect(byForm('mr-mime').final).toBe(true);
    expect(byForm('linoone').final).toBe(true);
    for (const name of ['farfetchd-galar', 'linoone-galar', 'sneasel-hisui', 'growlithe-hisui'])
      expect(byForm(name).final, name).toBe(false);
  });

  it('knows how each Pokémon evolved', () => {
    expect(is('evo:stone', 'raichu')).toBe(true);
    expect(is('evo:stone', 'raichu-alola')).toBe(true);
    expect(is('evo:trade', 'alakazam')).toBe(true);
    expect(is('evo:friendship', 'espeon')).toBe(true);
    expect(is('evo:friendship', 'persian-alola')).toBe(true);
    expect(is('evo:friendship', 'persian')).toBe(false);
    expect(is('evo:item', 'slowbro-galar')).toBe(true);
    expect(is('evo:branched', 'eevee')).toBe(true);
    expect(is('evo:branched', 'charmander')).toBe(false);
    expect(is('stage:nfe', 'pikachu')).toBe(true);
    expect(is('stage:nfe', 'raichu')).toBe(false);
    for (const c of conditions.values()) expect(c.description, c.id).toBeTruthy();
  });

  it('builds a grid for days across a year in both modes', () => {
    // Every fourth day of 2027 (the 40 days above are checked in full): fast enough for CI.
    for (let i = 0; i < 365; i += 4) {
      const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      for (const mode of ['normal', 'hard'] as const)
        expect(() => buildPuzzle(data, mode, day)).not.toThrow();
    }
  });
});

describe('Dailymon clues', () => {
  it('can draw any Pokémon: regional forms in their own region, Megas and Gigantamax', () => {
    const alola = poolFor(data, 'alola');
    expect(alola.some((m) => m.name === 'raichu-alola')).toBe(true);
    expect(poolFor(data, 'kanto').some((m) => m.name === 'raichu-alola')).toBe(false);
    const national = poolFor(data, 'nacional');
    expect(national).toHaveLength(data.grid.length);
    expect(national.some((m) => m.name === 'charizard-mega-x')).toBe(true);
    expect(national.some((m) => m.name === 'charizard-gmax')).toBe(true);
    // Forms share their species' number.
    expect(dexNumber(byForm('charizard-mega-x'))).toBe(6);
    expect(dexNumber(byForm('toxtricity-amped-gmax'))).toBe(849);
    expect(data.grid.every((m) => dexNumber(m) <= 1025)).toBe(true);
  });

  it('compares how they evolved and their Pokédex number', () => {
    const clue = (guess: string, answer: string, key: string) =>
      compare(byForm(guess), byForm(answer)).find((c) => c.key === key)!.verdict;
    expect(clue('leafeon', 'glaceon', 'evolution')).toBe('match');
    expect(clue('leafeon', 'vaporeon', 'evolution')).toBe('close');
    expect(clue('alakazam', 'vaporeon', 'evolution')).toBe('miss');
    // A regional form has its species' number: Alolan Raichu is No. 26, like Raichu.
    expect(clue('raichu-alola', 'raichu', 'number')).toBe('match');
    expect(clue('raichu-alola', 'pikachu', 'number')).toBe('lower');
    expect(compare(byForm('raichu-alola'), byForm('raichu')).at(-1)!.value).toBe(26);
    expect(compare(byForm('pikachu'), byForm('mew')).map((c) => c.key)).toEqual([
      'type1',
      'type2',
      'region',
      'stage',
      'evolution',
      'height',
      'weight',
      'number',
    ]);
  });
});

describe('Mestre Pokémon type choices', () => {
  const mon = (id: number) => data.byId.get(id)!;

  it('sends the Pokémon the player handles worst, keeping the ace for last', () => {
    // Against a Fire team, a Water foe is the hardest; the ace (last) waits.
    const foes = [25, 9, 6].map(mon);
    const fire = [mon(6), mon(59)];
    const answer = (foe: GameMon) =>
      Math.max(
        ...fire.map((m) => (m.types.includes('fire') && foe.types.includes('water') ? 0.5 : 1)),
      );
    for (let i = 0; i < 10; i++) expect(pickFoe(foes, [0, 1, 2], answer, Math.random)).toBe(1);
    expect(pickFoe(foes, [2], answer, Math.random)).toBe(2);
  });

  it('keeps every journey repeatable by seed', () => {
    const team = [445, 376, 448, 149, 248, 373].map(mon);
    expect(simulate(data, team, 'johto', 'x', 'hard')).toEqual(
      simulate(data, team, 'johto', 'x', 'hard'),
    );
  });

  it('keeps Normal about as hard as before and Hard clearly harder', () => {
    const normal = simulationRates(data, 'kanto', 300);
    const hard = simulationRates(data, 'kanto', 300, 'hard');
    expect(normal.champion).toBeGreaterThan(0.1);
    expect(normal.champion).toBeLessThan(0.32);
    expect(hard.champion).toBeLessThan(0.17);
    expect(hard.champion).toBeLessThan(normal.champion);
  }, 60000);
});

describe('Mestre Pokémon Hard', () => {
  it('gives every trainer of every region 6 valid Pokémon', () => {
    for (const region of Object.keys(LEAGUES) as (keyof typeof LEAGUES)[])
      for (let s = 0; s < (region === 'nacional' ? 20 : 1); s++) {
        const league = journeyLeague(data, region, `seed-${s}`, 'hard');
        for (const t of [
          ...league.gyms,
          ...league.elite,
          league.champion,
          ...(league.master ? [league.master] : []),
        ]) {
          expect(t.team, `${region} ${t.name}`).toHaveLength(6);
          for (const id of t.team) expect(data.byId.has(id), `${t.name} ${id}`).toBe(true);
        }
      }
  });

  it('has every hand-picked team valid, and completes the rest with the trainer type', () => {
    for (const [key, team] of Object.entries(HARD_TEAMS)) {
      expect(team, key).toHaveLength(6);
      for (const id of team) expect(data.byId.has(id), `${key} ${id}`).toBe(true);
    }
    const viola = LEAGUES.kalos.gyms[0];
    const team = hardTeam('kalos', viola, data);
    expect(team).toEqual(hardTeam('kalos', viola, data));
    expect(team.slice(0, 1)).toEqual(viola.team.slice(0, 1));
    expect(team[5]).toBe(viola.team[viola.team.length - 1]);
    for (const id of team.filter((id) => !viola.team.includes(id)))
      expect(data.byId.get(id)!.types).toContain('bug');
  });

  it('keeps every Normal team of 6 as it is, and brings it where the trainer has fewer', () => {
    for (const [region, league] of Object.entries(LEAGUES) as [CareerRegion, League][])
      for (const t of [
        ...league.gyms,
        ...league.elite,
        league.champion,
        ...(league.master ? [league.master] : []),
      ])
        if (t.team.length === 6)
          expect(hardTeam(region, t, data), `${region} ${t.name}`).toEqual(t.team);
    const lance = LEAGUES.kanto.elite.find((t) => t.name === 'Lance')!;
    expect(lance.team.length).toBeLessThan(6);
    expect(hardTeam('kanto', lance, data)).toEqual(
      LEAGUES.nacional.elite.find((t) => t.name === 'Lance')!.team,
    );
  });

  it('keeps the normal journey and its saves unchanged', () => {
    expect(journeyLeague(data, 'kanto', 'a', 'normal')).toBe(LEAGUES.kanto);
    expect(rerollsFor('kanto', 'hard')).toBe(0);
    expect(rerollsFor('kanto')).toBeGreaterThan(0);
  });
});

describe('Mestre Pokémon Hard unlocks', () => {
  beforeEach(() => localStorage.clear());

  it('opens one region at a time, Magnara after all nine', () => {
    expect(unlockedHard()).toEqual(['kanto']);
    expect(isHardOpen('johto')).toBe(false);
    expect(unlockAfter('kanto')).toBe('johto');
    expect(unlockAfter('kanto')).toBeNull();
    expect(isHardOpen('johto')).toBe(true);
    for (const r of HARD_ORDER.slice(1, -2)) unlockAfter(r);
    expect(isHardOpen('nacional')).toBe(false);
    expect(unlockAfter('paldea')).toBe('nacional');
    expect(unlockAfter('nacional')).toBeNull();
  });

  it('takes a password with spaces, lowercase or accents, and only a real one', () => {
    expect(redeemPassword('xyz')).toBeNull();
    expect(unlockedHard()).toEqual(['kanto']);
    expect(redeemPassword(' dunsparce ')).toBe('johto');
    expect(redeemPassword('Flámigo')).toBe('paldea');
    expect(unlockedHard()).toHaveLength(9);
    // An earlier password never closes what was open.
    redeemPassword('DUNSPARCE');
    expect(unlockedHard()).toHaveLength(9);
    expect(Object.values(HARD_PASSWORDS)).toContain('CASTFORM');
  });
});

describe('Mestre Pokémon special password', () => {
  it('is a perfect team of 6 known Pokémon, checked by its hash only', async () => {
    expect(await sha256('ABC')).toBe(
      'b5d4045c3f466fa91fe2cc6abe79232a1a57cdf104f7a26e716e0a1e2789df78',
    );
    expect(PERFECT_HASH).toMatch(/^[0-9a-f]{64}$/);
    expect(await isPerfectPassword('mestre')).toBe(false);
    expect(PERFECT_TEAM).toHaveLength(6);
    for (const id of PERFECT_TEAM) expect(data.byId.has(id), String(id)).toBe(true);
    const perfect = PERFECT_TEAM.map((id) => data.byId.get(id)!);
    const arceusWins = Array.from({ length: 10 }, (_, i) => `hard:perfeito-${i}`).filter(
      (seed) =>
        isMaster(simulate(data, perfect, 'nacional', seed, 'hard')) &&
        simulateMaster(data, perfect, 'nacional', seed, 'hard')?.won &&
        simulateArceus(data, perfect, seed).won,
    );
    expect(arceusWins.length).toBeGreaterThanOrEqual(7);
    expect(normalizePassword(' a b ')).toBe('AB');
  });
});

describe('Mestre Pokémon Ditto', () => {
  it('turns into the first foe it faces in each battle and keeps that form', () => {
    const ditto = data.byId.get(DITTO)!;
    const league = journeyLeague(data, 'kanto', 'ditto', 'hard');
    let fought = 0;
    for (let i = 0; i < 40; i++) {
      const team = [ditto, ...[3, 6, 9, 65, 68].map((id) => data.byId.get(id)!)];
      const trainer = league.elite[i % league.elite.length];
      const result = battle(team, trainer, 'elite', 0, 1, data.byId, seededRandom(`d-${i}`));
      const mine = result.duels.filter((d) => d.mine === DITTO);
      if (!mine.length) continue;
      fought++;
      expect(mine[0].form).toBe(mine[0].theirs);
      expect(new Set(mine.map((d) => d.form)).size).toBe(1);
      expect(result.duels.filter((d) => d.mine !== DITTO).every((d) => d.form === undefined)).toBe(
        true,
      );
    }
    expect(fought).toBeGreaterThan(10);
  });

  it('wins a fair share of its duels instead of almost none', () => {
    const ditto = data.byId.get(DITTO)!;
    let duels = 0;
    let wins = 0;
    for (let i = 0; i < 30; i++) {
      const team = [ditto, ...[3, 6, 9, 65, 68].map((id) => data.byId.get(id)!)];
      for (const b of simulate(data, team, 'kanto', `ditto-${i}`))
        for (const d of b.duels)
          if (d.mine === DITTO) {
            duels++;
            if (d.won) wins++;
          }
    }
    expect(wins / duels).toBeGreaterThan(0.45);
  });

  it('fights Arceus as Arceus, with its bulk', () => {
    const team = [DITTO, 350, 640, 466, 452, 866].map((id) => data.byId.get(id)!);
    let checked = 0;
    for (let i = 0; i < 10; i++) {
      const turns = simulateArceus(data, team, `arc-ditto-${i}`).turns;
      // With Arceus' base stats it comes in first and a neutral hit takes little from it
      // (an untransformed Ditto would lose well over a third of its HP).
      expect(turns[0].mine).toBe(DITTO);
      turns.forEach((t, k) => {
        if (t.mine !== DITTO || t.target !== 'mine' || t.hit !== 1) return;
        const before = k > 0 && turns[k - 1].mine === DITTO ? turns[k - 1].mineHp : 1;
        expect(before - t.mineHp).toBeLessThan(0.25);
        checked++;
      });
    }
    expect(checked).toBeGreaterThan(5);
  });
});

describe('Mestre Pokémon Arceus', () => {
  const team = [350, 640, 466, 452, 866, 881].map((id) => data.byId.get(id)!);

  it('is repeatable and follows the double battle rules', () => {
    expect(data.byId.get(ARCEUS)!.bst).toBe(720);
    const fight = simulateArceus(data, team, 'arc-110');
    expect(simulateArceus(data, team, 'arc-110')).toEqual(fight);
    const last = fight.turns[fight.turns.length - 1];
    if (fight.won) expect(last.arceusHp).toBe(0);
    else {
      expect(last.arceusHp).toBeGreaterThan(0);
      expect(fight.turns.filter((t) => t.fainted === 'mine')).toHaveLength(6);
    }
  });

  it('never hits an immune target and also hits Red, Snorlax included', () => {
    let onSnorlax = 0;
    for (let i = 0; i < 10; i++)
      for (const turn of simulateArceus(data, team, `t-${i}`).turns) {
        expect(turn.hit).toBeGreaterThan(0);
        expect(turn.arceusHp).toBeGreaterThanOrEqual(0);
        if (turn.target === 'red' && turn.red === 143) onSnorlax++;
      }
    expect(onSnorlax).toBeGreaterThan(5);
  });

  it('is beaten by some teams that beat Red, never by a weak one', () => {
    const winners = [
      ['arc-110', 350, 640, 466, 452, 866, 881],
      ['arc-267', 493, 724, 452, 701, 523, 1018],
      ['arc-291', 1013, 135, 248, 232, 959, 306],
      ['arc-300', 839, 212, 230, 1023, 730, 914],
    ] as const;
    const results = winners.map(
      ([seed, ...ids]) =>
        simulateArceus(
          data,
          ids.map((id) => data.byId.get(id)!),
          seed,
        ).won,
    );
    expect(results.some(Boolean)).toBe(true);
    expect(results.every(Boolean)).toBe(false);
    const weak = [10, 13, 129, 265, 401, 191].map((id) => data.byId.get(id)!);
    const lost = simulateArceus(data, weak, 'weak');
    expect(lost.won).toBe(false);
    expect(lost.turns.filter((t) => t.fainted === 'mine')).toHaveLength(6);
  });
});

describe('Mestre Pokémon Madness', () => {
  it('has 16 trainers with 6 known Pokémon each', () => {
    expect(MADNESS_TRAINERS).toHaveLength(16);
    expect(new Set(MADNESS_TRAINERS.map((t) => t.name)).size).toBe(16);
    for (const trainer of MADNESS_TRAINERS) {
      expect(trainer.team, trainer.name).toHaveLength(6);
      for (const id of trainer.team) expect(data.byId.has(id), `${trainer.name} ${id}`).toBe(true);
    }
  });

  it('puts the player in one place of the bracket, the same for a seed', () => {
    const bracket = madnessBracket('m-1');
    expect(bracket).toHaveLength(16);
    expect(bracket.filter((t) => t === null)).toHaveLength(1);
    expect(madnessBracket('m-1')).toEqual(bracket);
  });

  it('offers special Pokémon about 2 times in 3, everyday ones about 1 in 3', () => {
    const pool = madnessPool(data);
    const shown = Array.from({ length: 300 }, (_, i) => madnessOffers(pool, `r${i}`, 0, [])).flat();
    const share = (flags: string[]) =>
      shown.filter((m) => flags.some((f) => m.flags.includes(f))).length / shown.length;
    const special = share([
      'legendary',
      'mythical',
      'mega-form',
      'paradox',
      'ultra-beast',
      'pseudo',
    ]);
    expect(1 - special).toBeGreaterThan(0.25);
    expect(1 - special).toBeLessThan(0.42);
    expect(share(['pseudo'])).toBeGreaterThan(0.1);
  });

  it('plays a knockout: rounds halve, the player stops at the first loss', () => {
    const team = PERFECT_TEAM.map((id) => data.byId.get(id)!);
    for (let i = 0; i < 10; i++) {
      const result = simulateMadness(data, team, `k-${i}`);
      expect(simulateMadness(data, team, `k-${i}`)).toEqual(result);
      expect(result.rounds).toHaveLength(4);
      result.rounds.forEach((matches, round) => expect(matches).toHaveLength(8 >> round));
      // The winners of a round meet in the next one.
      for (let round = 1; round < 4; round++)
        expect(result.rounds[round].flatMap((m) => [m.a, m.b])).toEqual(
          result.rounds[round - 1].map((m) => m.winner),
        );
      expect(result.battles.length).toBeGreaterThanOrEqual(1);
      expect(result.battles.length).toBeLessThanOrEqual(4);
      expect(result.battles.slice(0, -1).every((b) => b.won)).toBe(true);
      expect(result.champion).toBe(result.battles.length === 4 && result.battles[3].won);
    }
    const weak = [10, 13, 129, 265, 401, 191].map((id) => data.byId.get(id)!);
    expect(simulateMadness(data, weak, 'weak').champion).toBe(false);
  });

  it('is won by about 10% of good drafts', () => {
    const rate = madnessRate(data, 300);
    expect(rate).toBeGreaterThan(0.04);
    expect(rate).toBeLessThan(0.18);
  }, 60000);

  it('counts an Arceus win from before Madness existed', () => {
    localStorage.clear();
    expect(isMadnessOpen()).toBe(false);
    localStorage.setItem('adibdex-games:mestre:arceus:hard:x', 'false');
    expect(isMadnessOpen()).toBe(false);
    localStorage.setItem('adibdex-games:mestre:arceus:hard:y', 'true');
    expect(isMadnessOpen()).toBe(true);
    localStorage.clear();
  });

  it('opens with its password', () => {
    expect(isMadnessPassword(' Arceus ')).toBe(true);
    expect(isMadnessPassword('arceu')).toBe(false);
  });
});

describe('Mestre Pokémon engine pick', () => {
  const draft = (seed: string, choose: (round: number) => number) => {
    const pool = careerPool(data, 'kanto');
    const rounds: GameMon[][] = [];
    const picks: GameMon[] = [];
    for (let round = 0; round < 6; round++) {
      const options = offers(
        pool,
        seed,
        round,
        0,
        picks.map((m) => m.id),
      );
      rounds.push(options);
      picks.push(options[choose(round) % options.length]);
    }
    return { rounds, picks };
  };

  it('builds the best-rated team from each round’s options, never below the player', () => {
    for (let i = 0; i < 10; i++) {
      const { rounds, picks } = draft(`motor-${i}`, (r) => r + i);
      const { team } = bestTeam(rounds, picks);
      expect(team).toHaveLength(6);
      team.forEach((m, r) => expect(rounds[r].map((o) => o.id)).toContain(m.id));
      expect(new Set(team.map((m) => m.id)).size).toBe(6);
      expect(rateTeam(team).total).toBeGreaterThanOrEqual(rateTeam(picks).total);
      // No other choice of the same options rates higher.
      for (let r = 0; r < 6; r++)
        for (const option of rounds[r]) {
          if (team.some((m) => m.id === option.id)) continue;
          const other = team.map((m, k) => (k === r ? option : m));
          expect(rateTeam(other).total).toBeLessThanOrEqual(rateTeam(team).total);
        }
    }
  });

  it('keeps the player’s team when nothing else was offered', () => {
    const { picks } = draft('motor-unico', () => 0);
    const { team } = bestTeam(
      picks.map((m) => [m]),
      picks,
    );
    expect(team.map((m) => m.id)).toEqual(picks.map((m) => m.id));
  });

  it('says how far the engine’s team would have gone next to the player’s', () => {
    for (let i = 0; i < 10; i++) {
      const { rounds, picks } = draft(`motor-jornada-${i}`, (r) => r + i);
      const { team } = bestTeam(rounds, picks);
      const mine = simulate(data, picks, 'kanto', `motor-jornada-${i}`);
      const engine = simulate(data, team, 'kanto', `motor-jornada-${i}`);
      // Same journey for the same team; a journey stops at its first loss.
      expect(simulate(data, team, 'kanto', `motor-jornada-${i}`)).toEqual(engine);
      expect(engine.slice(0, -1).every((b) => b.won)).toBe(true);
      expect(compareReach(engine, mine)).toBe(Math.sign(battlesWon(engine) - battlesWon(mine)));
    }
    const won = { won: true };
    const lost = { won: false };
    expect(compareReach([won, won, lost], [won, lost])).toBe(1);
    expect(compareReach([won, lost], [won, lost])).toBe(0);
    expect(compareReach([lost], [won, won, lost])).toBe(-1);
  });
});
