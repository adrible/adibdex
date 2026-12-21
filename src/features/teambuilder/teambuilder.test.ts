import { readFileSync } from 'node:fs';
import {
  casualDex,
  casualGames,
  indexData,
  type CasualData,
  type CatalogPokemon,
  type ModsData,
  type TbData,
  type TbUsage,
  stoneFor,
} from './data';
import { teamToShowdown } from './showdown';
import { teamToCobblemon } from './minecraft';
import {
  commonThreats,
  effectiveness,
  defensiveChart,
  offensiveCoverage,
  speedTiers,
  suggestPartners,
  teamRoles,
  validate,
} from './analysis';
import {
  battleForm,
  calcStats,
  gmaxOf,
  maxMoveOf,
  megasOf,
  zCrystalsFor,
  zMovesOf,
  memberFromPick,
  newMember,
  setSp,
  type Team,
} from './team';
import {
  fillTeam,
  randomMoves,
  suggestItems,
  suggestMoves,
  suggestNature,
  suggestSpreads,
} from './recommend';
import { teamVerdict } from './verdict';
import { decodeTeam, encodeTeam, moveTeam, teamToText, textToTeam } from './share';

const dex = indexData(
  JSON.parse(readFileSync('public/data/teambuilder/champions.json', 'utf8')) as TbData,
);
const usage = JSON.parse(
  readFileSync('public/data/teambuilder/champions-vgc-usage.json', 'utf8'),
) as TbUsage;
const COMPETITIVE = { mode: 'competitive', format: 'vgc', game: 'champions' } as const;
const get = (id: string) => {
  const pokemon = dex.byId.get(id);
  if (!pokemon) throw new Error(id);
  return pokemon;
};

describe('Champions stats', () => {
  it('uses the level 50 formula with Stat Points and no IVs', () => {
    // Garchomp 108/130/95/80/85/102, Jolly, 32 Atk / 32 Spe / 2 HP.
    const stats = calcStats(get('garchomp').stats, [2, 32, 0, 0, 0, 32], 'jolly');
    expect(stats).toEqual([185, 182, 115, 90, 105, 169]);
  });

  it('keeps Stat Points within 32 per stat and 66 in total', () => {
    let sp = setSp([0, 0, 0, 0, 0, 0], 0, 50);
    expect(sp[0]).toBe(32);
    sp = setSp(sp, 1, 32);
    sp = setSp(sp, 2, 32);
    expect(sp[2]).toBe(2);
  });
});

describe('team analysis', () => {
  const incineroar = memberFromPick(dex, get('incineroar'), usage.pokemon.incineroar);
  const team: Team = { ...COMPETITIVE, members: [incineroar] };

  it('fills the most used legal set from the ladder', () => {
    expect(incineroar.ability).toBe('intimidate');
    expect(incineroar.moves).toContain('fakeout');
    expect(incineroar.moves).toHaveLength(4);
    expect(incineroar.sp.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(66);
  });

  it('turns a picked Mega into its base form holding the stone', () => {
    const member = memberFromPick(dex, get('charizardmegay'), usage.pokemon.charizardmegay);
    expect(member.species).toBe('charizard');
    expect(member.item).toBe('charizarditey');
    expect(speedTiers(dex, { ...COMPETITIVE, members: [member] })[0].name).toBe('Mega Charizard Y');
  });

  it('reads types, abilities and roles', () => {
    const chart = defensiveChart(dex, team);
    expect(chart.find((r) => r.type === 'Water')?.values).toEqual([2]);
    expect(chart.find((r) => r.type === 'Psychic')?.values).toEqual([0]);
    const roles = teamRoles(dex, team);
    expect(roles.find((r) => r.id === 'fakeout')?.members).toEqual([0]);
    expect(roles.find((r) => r.id === 'intimidate')?.members).toEqual([0]);
    expect(roles.some((r) => r.id === 'hazards')).toBe(false);
    expect(offensiveCoverage(dex, team).find((r) => r.type === 'Grass')?.by).toContain('Fire');
  });

  it('applies Levitate and similar immunities', () => {
    const rotom = newMember(get('rotomwash'));
    rotom.ability = 'levitate';
    const chart = defensiveChart(dex, { ...COMPETITIVE, members: [rotom] });
    expect(chart.find((r) => r.type === 'Ground')?.values).toEqual([0]);
  });

  it('flags Species Clause, Item Clause and several Megas', () => {
    const a = { ...newMember(get('garchomp')), item: 'garchompite' };
    const b = { ...newMember(get('garchomp')), item: 'garchompite' };
    const c = { ...newMember(get('charizard')), item: 'charizarditey' };
    const texts = validate(dex, { ...COMPETITIVE, members: [a, b, c] }).map((w) => w.text[1]);
    expect(texts.some((t) => t.includes('Species Clause'))).toBe(true);
    expect(texts.some((t) => t.includes('Item Clause'))).toBe(true);
    expect(texts.some((t) => t.includes('only one can Mega Evolve'))).toBe(true);
  });

  it('suggests partners and threats from ladder data', () => {
    const suggestions = suggestPartners(dex, team, usage);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.every((s) => (s.pokemon.base ?? s.pokemon.id) !== 'incineroar')).toBe(true);
    expect(new Set(suggestions.map((s) => s.pokemon.base ?? s.pokemon.id)).size).toBe(
      suggestions.length,
    );
    expect(commonThreats(dex, team, usage).every((t) => t.hits.includes(0))).toBe(true);
  });
});

describe('stat suggestions', () => {
  it('offers ladder spreads first, then legal spreads from the base stats', () => {
    const tips = suggestSpreads(get('incineroar'), usage.pokemon.incineroar.spreads, true);
    expect(tips[0].share).toBeGreaterThan(0);
    for (const tip of tips) {
      expect(tip.sp.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(66);
      expect(Math.max(...tip.sp)).toBeLessThanOrEqual(32);
    }
    const chomp = suggestSpreads(get('garchomp'), undefined, false);
    expect(chomp[0]).toMatchObject({ nature: 'jolly', sp: [2, 32, 0, 0, 0, 32] });
    expect(chomp.at(-1)?.sp).toEqual([32, 0, 17, 0, 17, 0]);
  });

  it('suggests a Trick Room spread for slow attackers in doubles only', () => {
    const slow = get('kingambit');
    expect(suggestSpreads(slow, undefined, true).some((t) => t.nature === 'brave')).toBe(true);
    expect(suggestSpreads(slow, undefined, false).some((t) => t.nature === 'brave')).toBe(false);
  });

  it('picks natures by role', () => {
    expect(suggestNature(get('garchomp'))).toBe('jolly');
    expect(suggestNature(get('gholdengo'))).toBe('timid');
  });
});

describe('share links', () => {
  const team: Team = {
    ...COMPETITIVE,
    format: 'bss',
    members: [
      memberFromPick(dex, get('incineroar'), usage.pokemon.incineroar),
      memberFromPick(dex, get('garchomp'), usage.pokemon.garchomp),
    ],
  };

  it('round-trips a team through the text form', () => {
    expect(textToTeam(teamToText(team), dex)).toEqual(team);
  });

  it('round-trips through the link code', async () => {
    const code = await encodeTeam(team);
    expect(code).toMatch(/^[zt][A-Za-z0-9_-]+$/);
    expect(await decodeTeam(code, dex)).toEqual(team);
  });

  it('keeps shiny members, and reads older links as not shiny', () => {
    const shiny: Team = {
      ...team,
      members: [{ ...team.members[0], shiny: true }, team.members[1]],
    };
    const text = teamToText(shiny);
    expect(text.split('~')[2]).toMatch(/,s$/);
    expect(textToTeam(text, dex)).toEqual(shiny);
    expect(textToTeam(teamToText(team), dex)!.members[0].shiny).toBeUndefined();
  });

  it('drops what is not legal and ignores broken codes', async () => {
    const text = '1~vgc~garchomp,notanitem,levitate,jolly,earthquake.fly.splash,40.40.0.0.0.0';
    const decoded = textToTeam(text, dex)!;
    expect(decoded.members[0].item).toBe('');
    expect(decoded.members[0].ability).toBe('sandveil');
    expect(decoded.members[0].moves).toEqual(['earthquake']);
    expect(decoded.members[0].sp.slice(0, 2)).toEqual([32, 32]);
    expect(await decodeTeam('z!!!', dex)).toBeNull();
    expect(await decodeTeam('', dex)).toBeNull();
  });
});

describe('Showdown export', () => {
  it('writes the import/export text, with Stat Points as EVs and the Mega as its stone', () => {
    const charizard = {
      ...newMember(get('charizard')),
      item: 'charizarditey',
      ability: 'solarpower',
      nature: 'timid',
      moves: ['heatwave', 'protect'],
      sp: [2, 0, 0, 32, 0, 32] as Team['members'][0]['sp'],
      shiny: true,
    };
    const text = teamToShowdown(dex, {
      ...COMPETITIVE,
      members: [charizard, newMember(get('raichualola'))],
    });
    expect(text).toBe(
      [
        'Charizard @ Charizardite Y',
        'Ability: Solar Power',
        'Level: 50',
        'Shiny: Yes',
        'EVs: 2 HP / 32 SpA / 32 Spe',
        'Timid Nature',
        '- Heat Wave',
        '- Protect',
        '',
        'Raichu-Alola',
        'Ability: Surge Surfer',
        'Level: 50',
        'Serious Nature',
        '',
      ].join('\n'),
    );
  });
});

describe('casual mode', () => {
  const raw = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'));
  const catalog: CatalogPokemon[] = raw.entries.map(
    (e: CatalogPokemon & { moveGames: number[] }) => ({
      ...e,
      moveGames: Object.fromEntries(e.moves.map((m, i) => [m, raw.gameSets[e.moveGames[i]]])),
    }),
  );
  const casual = JSON.parse(
    readFileSync('public/data/teambuilder/casual.json', 'utf8'),
  ) as CasualData;
  const sv = casualDex(catalog, casual, 'scarlet-violet');
  const rb = casualDex(catalog, casual, 'red-blue');

  it('limits Pokémon, moves and items to the chosen game', () => {
    expect(rb.byId.has('charmander')).toBe(true);
    // FireRed/LeafGreen has move data for all 386, but Flygon can't be found there; the
    // Sevii Islands bring Johto Pokémon, evolutions and breeding add Crobat and Pichu.
    const frlg = casualDex(catalog, casual, 'firered-leafgreen');
    expect(frlg.byId.has('dragonite')).toBe(true);
    for (const id of ['heracross', 'crobat', 'pichu', 'espeon'])
      expect(frlg.byId.has(id)).toBe(true);
    for (const id of ['flygon', 'aggron', 'togekiss']) expect(frlg.byId.has(id)).toBe(false);
    expect(frlg.pickable.length).toBeGreaterThan(151);
    expect(rb.byId.has('garchomp')).toBe(false);
    expect(sv.byId.get('garchomp')?.moves).toContain('earthquake');
    expect(rb.items.leftovers).toBeUndefined();
    expect(sv.items.leftovers?.name).toBe('Leftovers');
    expect(sv.moves.earthquake).toMatchObject({ type: 'Ground', category: 'Physical' });
  });

  it('says what it thinks of a casual team', () => {
    const casualTeam = (ids: string[]): Team => ({
      mode: 'casual',
      format: 'vgc',
      game: 'scarlet-violet',
      members: ids.map((id) => newMember(sv.byId.get(id)!)),
    });
    // Three Ice-weak Pokémon with no answer and two Grass types: a clear hole.
    const weak = teamVerdict(sv, casualTeam(['garchomp', 'dragonite', 'meowscarada', 'gogoat']))!;
    expect(weak.weaknesses.some((w) => w[1].startsWith('Ice is a problem'))).toBe(true);
    expect(weak.tips.some((t) => t[1].includes('slots are open'))).toBe(true);
    const strong = teamVerdict(
      sv,
      casualTeam(['garchomp', 'gholdengo', 'kingambit', 'rotom', 'corviknight', 'primarina']),
    )!;
    expect(strong.total).toBeGreaterThan(weak.total);
    expect(strong.coverage).toBeGreaterThanOrEqual(weak.coverage);
    for (const v of [weak, strong])
      for (const key of ['total', 'power', 'coverage', 'defense', 'balance'] as const) {
        expect(v[key]).toBeGreaterThanOrEqual(0);
        expect(v[key]).toBeLessThanOrEqual(100);
      }
    expect(strong.build).toBeGreaterThanOrEqual(0);
    const caterpie = teamVerdict(sv, casualTeam(['charmander']))!;
    expect(caterpie.weaknesses.some((w) => w[1].includes('not fully evolved'))).toBe(true);
  });

  it('explains immunities and checks abilities, natures, items and moves', () => {
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'scarlet-violet',
      members: ['garchomp', 'tinkaton', 'swampert', 'ceruledge', 'brutebonnet', 'vikavolt'].map(
        (id) => newMember(sv.byId.get(id)!),
      ),
    };
    const bare = teamVerdict(sv, team)!;
    const immunities = bare.strengths.find((s) => s[1].startsWith('Immunities'))![1];
    // Fire only through Ceruledge's Flash Fire; Ground through Vikavolt's Levitate.
    expect(immunities).toContain('Fire (Ceruledge, thanks to Flash Fire)');
    expect(immunities).toContain('Ground (Vikavolt, thanks to Levitate)');
    expect(immunities).toContain('Electric (Garchomp and Swampert)');
    expect(bare.tips.some((t) => t[1].startsWith('Garchomp: Sand Veil only works'))).toBe(true);
    expect(bare.tips[0][1]).toContain('Pick the moves');

    const [garchomp, , swampert, ceruledge, , vikavolt] = team.members;
    garchomp.moves = ['earthquake', 'dragonclaw', 'swordsdance', 'firefang'];
    garchomp.nature = 'modest';
    garchomp.item = 'choiceband';
    garchomp.ability = 'roughskin';
    swampert.moves = ['surf', 'earthpower', 'icebeam', 'scald'];
    ceruledge.moves = ['bitterblade', 'poltergeist', 'willowisp', 'shadowsneak'];
    vikavolt.moves = ['thunderbolt', 'bugbuzz', 'voltswitch', 'energyball'];
    vikavolt.item = 'charcoal';
    const built = teamVerdict(sv, team)!;
    const tips = built.tips.map((t) => t[1]).join(' | ');
    expect(tips).toContain("Modest nature lowers Garchomp's Attack");
    expect(tips).toContain('Choice Band locks Garchomp into one move');
    expect(tips).toContain('Swampert has 110 Attack against 85 Sp. Atk');
    expect(tips).toContain('Charcoal boosts Fire moves, and Vikavolt has none');
    expect(tips).not.toContain('Sand Veil');
    expect(built.strengths.some((s) => s[1].startsWith('More than attacks'))).toBe(true);

    garchomp.nature = 'jolly';
    garchomp.item = 'lifeorb';
    swampert.moves = ['waterfall', 'earthquake', 'icepunch', 'stealthrock'];
    vikavolt.item = 'magnet';
    expect(teamVerdict(sv, team)!.build).toBeGreaterThan(built.build);
  });

  it('analyses a casual team without competitive rules', () => {
    const garchomp = newMember(sv.byId.get('garchomp')!);
    garchomp.moves = ['earthquake', 'dragonclaw'];
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'scarlet-violet',
      members: [garchomp],
    };
    expect(teamRoles(sv, team)).toEqual([]);
    expect(validate(sv, team).every((w) => w.level === 'warn')).toBe(true);
    expect(speedTiers(sv, team)[0].speed).toBe(102);
    expect(defensiveChart(sv, team).find((r) => r.type === 'Ice')?.values).toEqual([4]);
    const suggestions = suggestPartners(sv, team, null);
    expect(suggestions).toHaveLength(9);
    expect(suggestions.every((s) => !s.pokemon.nfe)).toBe(true);
    expect(sv.byId.get('charmeleon')?.nfe).toBe(true);
    expect(sv.byId.get('corsola')?.nfe).toBeUndefined();
    expect(suggestions[0].reasons[0][1]).toMatch(/^Resists/);
    // Garchomp is weak to Ice (×4), Dragon and Fairy: the best partners cover that, and none
    // repeats the ×4 Ice weakness.
    for (const { pokemon } of suggestions.slice(0, 3))
      expect(['Ice', 'Dragon', 'Fairy'].some((t) => effectiveness(sv, t, pokemon.types) < 1)).toBe(
        true,
      );
    expect(suggestions.every(({ pokemon }) => effectiveness(sv, 'Ice', pokemon.types) < 4)).toBe(
      true,
    );
  });

  it('offers only games with enough data and drops items where there are none', () => {
    const games = casualGames(catalog, Object.keys(casual.games));
    expect(games).toContain('scarlet-violet');
    expect(games).toContain('red-blue');
    for (const hidden of ['blue-japan', 'colosseum', 'xd', 'the-teal-mask', 'champions'])
      expect(games).not.toContain(hidden);
    expect(games.indexOf('scarlet-violet')).toBeLessThan(games.indexOf('red-blue'));
    const letsGo = casualDex(catalog, casual, 'lets-go-pikachu-lets-go-eevee');
    expect(letsGo.noItems).toBe(true);
    expect(Object.keys(letsGo.items)).toHaveLength(0);
    expect(letsGo.byId.get('pikachu')?.abilities).toEqual([]);
  });

  it('recommends same-type and coverage moves and fitting items', () => {
    const garchomp = newMember(sv.byId.get('garchomp')!);
    garchomp.moves = ['earthquake'];
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'scarlet-violet',
      members: [garchomp],
    };
    const moves = suggestMoves(sv, team, 0);
    expect(sv.moves[moves[0].id].type).toBe('Dragon');
    expect(moves.every((tip) => !['earthquake', 'gigaimpact'].includes(tip.id))).toBe(true);
    expect(moves.some((tip) => tip.reasons[0][1].startsWith('Covers'))).toBe(true);
    // Even with everything covered there are always tips left (strong attacks, status moves).
    garchomp.moves = ['earthquake', 'dragonclaw', 'stoneedge'];
    const more = suggestMoves(sv, team, 0);
    expect(more.length).toBeGreaterThanOrEqual(4);
    expect(more.some((tip) => tip.id === 'swordsdance')).toBe(true);
    const items = suggestItems(sv, garchomp).map((tip) => tip.id);
    expect(items).toContain('lifeorb');
    expect(items.some((id) => id.endsWith('iumz'))).toBe(false);
    // Sun/Moon has Z-Crystals: Garchomp gets the one for its main attacking type.
    const sm = casualDex(catalog, casual, 'sun-moon');
    const smChomp = { ...newMember(sm.byId.get('garchomp')!), moves: ['earthquake'] };
    expect(suggestItems(sm, smChomp)).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'groundiumz' })]),
    );
  });

  it('offers moves learned before evolving, and keeps them in links', () => {
    const raichu = sv.byId.get('raichu')!;
    const fromPikachu = Object.entries(raichu.prevoMoves ?? {});
    expect(fromPikachu.length).toBeGreaterThan(0);
    const [move, from] = fromPikachu[0];
    expect(['Pikachu', 'Pichu']).toContain(from);
    expect(raichu.moves).not.toContain(move);
    const member = { ...newMember(raichu), nature: 'timid', moves: [move] };
    const team: Team = { mode: 'casual', format: 'vgc', game: 'scarlet-violet', members: [member] };
    const back = textToTeam(teamToText(team), sv)!;
    expect(back.members[0].moves).toEqual([move]);
    expect(back.members[0].nature).toBe('timid');
    // Generation 1 and 2 games have no natures.
    expect(rb.noNatures).toBe(true);
    expect(sv.noNatures).toBe(false);
  });

  it('shares casual teams and carries members across modes', () => {
    const member = newMember(sv.byId.get('garchomp')!);
    member.moves = ['earthquake'];
    const team: Team = { mode: 'casual', format: 'vgc', game: 'scarlet-violet', members: [member] };
    expect(textToTeam(teamToText(team), sv)).toEqual(team);
    const moved = moveTeam(team, { mode: 'competitive', format: 'vgc', game: 'champions' }, dex);
    expect(moved.mode).toBe('competitive');
    expect(moved.members[0].species).toBe('garchomp');
    expect(moved.members[0].moves).toEqual(['earthquake']);
  });

  it('fills a team from the Randomizer with sets legal in its game', () => {
    const species = ['charizard', 'gengar', 'snorlax'];
    const bare = (game: string, d: typeof sv): Team => ({
      mode: 'casual',
      format: 'vgc',
      game,
      members: species.map((id) => newMember(d.byId.get(id)!)),
    });
    const filled = fillTeam(sv, bare('scarlet-violet', sv), null);
    for (const member of filled.members) {
      const pokemon = sv.byId.get(member.species)!;
      expect(member.moves).toHaveLength(4);
      expect(
        member.moves.every((id) => pokemon.moves.includes(id) || pokemon.prevoMoves?.[id]),
      ).toBe(true);
      expect(member.nature).toBe(suggestNature(pokemon));
    }
    // Red/Blue: moves of that game only, and no natures.
    const old = fillTeam(rb, bare('red-blue', rb), null);
    expect(old.members.every((m) => m.moves.length > 0 && m.nature === 'serious')).toBe(true);
    expect(old.members.flatMap((m) => m.moves).every((id) => rb.moves[id])).toBe(true);
    // Members that already have moves are kept.
    const kept = bare('scarlet-violet', sv);
    kept.members[0].moves = ['flamethrower'];
    expect(fillTeam(sv, kept, null).members[0].moves).toEqual(['flamethrower']);
    // Champions: the most used set, with no repeated items.
    const champs = fillTeam(
      dex,
      { ...COMPETITIVE, members: ['incineroar', 'garchomp'].map((id) => newMember(get(id))) },
      usage,
    );
    expect(champs.members[0].moves).toHaveLength(4);
    expect(champs.members[0].item).not.toBe(champs.members[1].item);
    // Off the ladder: suggested nature and moves instead of an empty set.
    const rare = dex.pickable.find((p) => !usage.pokemon[p.id])!;
    const [alone] = fillTeam(dex, { ...COMPETITIVE, members: [newMember(rare)] }, usage).members;
    expect(alone.moves).toHaveLength(4);
    expect(alone.nature).toBe(suggestNature(rare));
  });

  it('treats a Pokémon whose evolutions are not in the game as a final form', () => {
    const scyther = rb.byId.get('scyther')!;
    expect(scyther.nfe).toBeUndefined();
    expect(scyther.finalHere).toEqual(expect.arrayContaining(['Scizor']));
    expect(rb.byId.get('golbat')!.finalHere).toEqual(['Crobat']);
    // Evolutions in the game keep it unevolved.
    expect(rb.byId.get('eevee')!.nfe).toBe(true);
    expect(rb.byId.get('eevee')!.finalHere).toBeUndefined();
    expect(sv.byId.get('scyther')!.nfe).toBe(true);
    // Any game: everything it can become counts.
    const any = casualDex(catalog, casual, 'all');
    expect(any.byId.get('golbat')!.nfe).toBe(true);
    // Final here, so it can be suggested as a partner.
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'red-blue',
      members: ['snorlax', 'lapras', 'pikachu'].map((id) => newMember(rb.byId.get(id)!)),
    };
    expect(suggestPartners(rb, team, null).map((s) => s.pokemon.id)).toContain('scyther');
  });

  it('suggests ordinary Pokémon before legendaries', () => {
    expect(sv.byId.get('chienpao')!.legendary).toBe(true);
    expect(rb.byId.get('zapdos')!.legendary).toBe(true);
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'red-blue',
      members: ['garchomp', 'gengar']
        .filter((id) => rb.byId.has(id))
        .map((id) => newMember(rb.byId.get(id)!)),
    };
    const top = suggestPartners(rb, team, null).slice(0, 6);
    expect(top.length).toBeGreaterThan(0);
    expect(top.some((s) => s.pokemon.legendary)).toBe(false);
  });

  it('offers Megas where the game has them, each locked to its own stone', () => {
    const xy = casualDex(catalog, casual, 'x-y');
    const charizard = megasOf(xy, 'charizard');
    expect(charizard.map((m) => [m.name, m.stone])).toEqual([
      ['Mega Charizard X', 'charizarditex'],
      ['Mega Charizard Y', 'charizarditey'],
    ]);
    const oras = casualDex(catalog, casual, 'omega-ruby-alpha-sapphire');
    expect(megasOf(oras, 'latias')[0].stone).toBe('latiasite');
    expect(megasOf(oras, 'latios')[0].stone).toBe('latiosite');
    const member = { ...newMember(xy.byId.get('charizard')!), item: 'charizarditey' };
    expect(battleForm(xy, member)!.abilities).toEqual(['drought']);
    // Every stone in the data belongs to exactly one Mega, the same one Showdown links it to.
    const any = casualDex(catalog, casual, 'all');
    const stones = any.pokemon.filter((p) => p.mega).map((p) => p.stone);
    expect(new Set(stones).size).toBe(stones.length);
    for (const [id, item] of Object.entries(dex.items))
      if (item.mega && any.items[id])
        for (const mega of item.mega)
          if (any.byId.has(mega)) expect(any.byId.get(mega)!.stone).toBe(id);
    // No Megas in games without them.
    expect(megasOf(sv, 'charizard')).toEqual([]);
    expect(megasOf(rb, 'charizard')).toEqual([]);
    expect(stoneFor('pikachu-mega', ['charizarditex'])).toBeUndefined();
  });

  it('marks version exclusives, regional forms and natives of the game', () => {
    expect(rb.mechanics?.versions).toEqual(['Red', 'Blue']);
    expect(rb.byId.get('vileplume')!.only).toBe('Red');
    expect(rb.byId.get('vulpix')!.only).toBe('Blue');
    expect(rb.byId.get('pikachu')!.only).toBeUndefined();
    expect(rb.byId.get('pikachu')!.native).toBe(true);
    const sm = casualDex(catalog, casual, 'sun-moon');
    expect(sm.byId.get('vulpixalola')).toMatchObject({ only: 'Sun', regional: 'alola' });
    expect(sm.byId.get('sandshrewalola')).toMatchObject({ only: 'Moon', native: true });
    expect(sv.byId.get('taurospaldeablazebreed')!.only).toBe('Scarlet');
    expect(sv.byId.get('dragapult')!.only).toBe('Violet');
    expect(sv.byId.get('garchomp')!.only).toBeUndefined();
    // Games without versions or their data have no exclusives.
    expect(casualDex(catalog, casual, 'legends-arceus').mechanics?.versions).toBeUndefined();
  });

  it('turns on each game’s battle mechanic: Z-Moves, Dynamax and Tera', () => {
    expect(sv.mechanics).toMatchObject({ tera: true, region: 'paldea' });
    expect(sv.mechanics?.zMoves).toBeUndefined();
    expect(rb.mechanics?.tera).toBeUndefined();

    const sm = casualDex(catalog, casual, 'sun-moon');
    const decidueye = {
      ...newMember(sm.byId.get('decidueye')!),
      item: 'decidiumz',
      moves: ['spiritshackle', 'leafblade'],
    };
    expect(zCrystalsFor(sm, 'decidueye')).toContain('decidiumz');
    expect(zCrystalsFor(sm, 'gengar')).not.toContain('decidiumz');
    // Ultra Sun/Ultra Moon crystals are not in the first games.
    expect(zCrystalsFor(sm, 'lycanroc')).not.toContain('lycaniumz');
    expect(zMovesOf(sm, decidueye)).toEqual([['spiritshackle', 'Sinister Arrow Raid']]);
    expect(zMovesOf(sm, { ...decidueye, item: 'grassiumz' })).toEqual([
      ['leafblade', 'Bloom Doom'],
    ]);

    const swsh = casualDex(catalog, casual, 'sword-shield');
    const charizard = {
      ...newMember(swsh.byId.get('charizard')!),
      moves: ['flamethrower', 'airslash', 'roost'],
    };
    expect(gmaxOf(swsh, 'charizard')?.move).toBe('G-Max Wildfire');
    expect(maxMoveOf(swsh, charizard, 'flamethrower')).toBe('Max Flare');
    expect(maxMoveOf(swsh, { ...charizard, gmax: true }, 'flamethrower')).toBe('G-Max Wildfire');
    expect(maxMoveOf(swsh, charizard, 'roost')).toBe('Max Guard');
    expect(maxMoveOf(sv, charizard, 'flamethrower')).toBeUndefined();
  });

  it('keeps the Tera Type and Gigantamax in the link and the Showdown text', () => {
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'scarlet-violet',
      members: [{ ...newMember(sv.byId.get('garchomp')!), tera: 'Steel', shiny: true }],
    };
    expect(teamToText(team)).toMatch(/,s,steel$/);
    expect(textToTeam(teamToText(team), sv)).toEqual(team);
    expect(teamToShowdown(sv, team)).toContain('Tera Type: Steel');
    // Without a choice, its first type.
    const plain = { ...team, members: [{ ...team.members[0], tera: undefined, shiny: undefined }] };
    expect(teamToShowdown(sv, plain)).toContain('Tera Type: Dragon');

    const swsh = casualDex(catalog, casual, 'sword-shield');
    const gmax: Team = {
      ...team,
      game: 'sword-shield',
      members: [{ ...newMember(swsh.byId.get('charizard')!), gmax: true }],
    };
    expect(textToTeam(teamToText(gmax), swsh)).toEqual(gmax);
    expect(teamToShowdown(swsh, gmax)).toContain('Gigantamax: Yes');
    expect(teamToShowdown(swsh, gmax)).not.toContain('Tera Type');
    // Moving the team to a game without these drops them.
    const moved = moveTeam(gmax, { mode: 'casual', format: 'vgc', game: 'scarlet-violet' }, sv);
    expect(moved.members[0].gmax).toBeUndefined();
  });

  it('draws four different moves it can learn in the game', () => {
    const gengar = rb.byId.get('gengar')!;
    for (let i = 0; i < 20; i++) {
      const moves = randomMoves(rb, gengar);
      expect(new Set(moves).size).toBe(4);
      expect(moves.every((id) => gengar.moves.includes(id) || gengar.prevoMoves?.[id])).toBe(true);
    }
  });
});

describe('Minecraft mods', () => {
  const raw = JSON.parse(readFileSync('public/data/catalog.json', 'utf8'));
  const catalog: CatalogPokemon[] = raw.entries.map(
    (e: CatalogPokemon & { moveGames: number[] }) => ({
      ...e,
      moveGames: Object.fromEntries(e.moves.map((m, i) => [m, raw.gameSets[e.moveGames[i]]])),
    }),
  );
  const mods = JSON.parse(readFileSync('public/data/teambuilder/mods.json', 'utf8')) as ModsData;
  const casual = {
    ...(JSON.parse(readFileSync('public/data/teambuilder/casual.json', 'utf8')) as CasualData),
    mods,
  };
  const cobblemon = casualDex(catalog, casual, 'cobblemon');
  const pixelmon = casualDex(catalog, casual, 'pixelmon');

  it('offers only the Pokémon and items Cobblemon has, without Megas or Tera', () => {
    expect(cobblemon.mechanics?.mod).toMatchObject({
      id: 'cobblemon',
      species: mods.cobblemon.species,
    });
    expect(cobblemon.pokemon.every((p) => mods.cobblemon.pokemon[p.id])).toBe(true);
    expect(cobblemon.byId.get('vulpixalola')).toBeDefined();
    expect(cobblemon.pokemon.some((p) => p.mega)).toBe(false);
    expect(cobblemon.mechanics?.tera).toBeUndefined();
    expect(Object.keys(cobblemon.items).every((id) => mods.cobblemon.items[id])).toBe(true);
    expect(cobblemon.items.leftovers).toBeDefined();
  });

  it('uses the moves each Pokémon learns in Cobblemon', () => {
    for (const [id, { add = [], drop = [] }] of Object.entries(mods.cobblemon.moves).slice(0, 50)) {
      const pokemon = cobblemon.byId.get(id);
      if (!pokemon) continue;
      for (const move of add) if (casual.moves[move]) expect(pokemon.moves).toContain(move);
      for (const move of drop) expect(pokemon.moves).not.toContain(move);
    }
  });

  it('gives Pixelmon every Pokémon and battle mechanic', () => {
    expect(pixelmon.mechanics?.mod?.species).toBe(1025);
    expect(pixelmon.mechanics).toMatchObject({ mega: true, tera: true });
    expect(pixelmon.mechanics?.zMoves).toBeDefined();
    expect(pixelmon.mechanics?.gmax?.charizard).toBeDefined();
    expect(pixelmon.mechanics?.region).toBeUndefined();
  });

  it('writes the team as Cobblemon /pokegive commands', () => {
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'cobblemon',
      members: [
        {
          ...newMember(cobblemon.byId.get('ninetalesalola')!),
          ability: 'snowcloak',
          nature: 'timid',
          item: 'lifeorb',
          moves: ['moonblast', 'freezedry'],
          shiny: true,
        },
        { ...newMember(cobblemon.byId.get('pikachu')!), item: 'notanitem' },
      ],
    };
    const [first, second] = teamToCobblemon(cobblemon, team, mods.cobblemon).trim().split('\n');
    expect(first).toBe(
      '/pokegive ninetales alolan level=50 shiny=yes ability=snowcloak nature=timid held_item=cobblemon:life_orb moves=moonblast,freezedry',
    );
    expect(second).toMatch(/^\/pokegive pikachu level=50/);
    expect(second).not.toContain('held_item');
  });

  it('names regional forms as Showdown does, for Pixelmon’s editor', () => {
    const team: Team = {
      mode: 'casual',
      format: 'vgc',
      game: 'pixelmon',
      members: ['vulpixalola', 'taurospaldeacombatbreed', 'darmanitangalarstandard'].map((id) =>
        newMember(pixelmon.byId.get(id)!),
      ),
    };
    const names = teamToShowdown(pixelmon, team)
      .split('\n\n')
      .map((block) => block.split('\n')[0]);
    expect(names).toEqual(['Vulpix-Alola', 'Tauros-Paldea-Combat', 'Darmanitan-Galar']);
  });
});

describe('ability text in Portuguese', () => {
  it('translates every ability the data describes', () => {
    const pt = JSON.parse(
      readFileSync('public/data/teambuilder/abilities-pt.json', 'utf8'),
    ) as Record<string, string>;
    const casual = JSON.parse(
      readFileSync('public/data/teambuilder/casual.json', 'utf8'),
    ) as CasualData;
    const described = new Set([
      ...Object.keys(casual.abilities ?? {}),
      ...Object.entries(dex.abilities)
        .filter(([, a]) => a.desc)
        .map(([id]) => id),
    ]);
    // New abilities from a data update fall back to English until translated.
    const missing = [...described].filter((id) => !pt[id]);
    expect(missing.length).toBeLessThanOrEqual(described.size * 0.05);
    for (const text of Object.values(pt)) expect(text).not.toMatch(/Pokemon\b/);
  });
});
