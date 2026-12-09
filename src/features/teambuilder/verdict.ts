import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import type { TbDex, TbMove, TbPokemon } from './data';
import { defensiveChart, effectiveness } from './analysis';
import { suggestNature, TYPE_ITEMS } from './recommend';
import { battleForm, NATURES, type Team, type TeamMember } from './team';

/*
 * "What I think of your team": a rating like Mestre Pokémon's (power, coverage, defense,
 * balance and build) and plain-language remarks on what works, what doesn't and what to try.
 * Casual teams have no levels or training, so it reads base stats, types, abilities, natures,
 * items and moves.
 */

export type Text = [string, string];

export interface Verdict {
  /** 0 to 100. */
  total: number;
  power: number;
  coverage: number;
  defense: number;
  balance: number;
  /** How well each member is put together: moves, ability, nature and item. */
  build: number;
  headline: Text;
  strengths: Text[];
  weaknesses: Text[];
  tips: Text[];
}

const pt = (type: string) => TYPE_TRANSLATIONS[type.toLowerCase()] ?? type;
export const list = (items: string[], and: string) =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
const both = (types: string[]): Text => [list(types.map(pt), 'e'), list(types, 'and')];
const names = (items: string[]): Text => [list(items, 'e'), list(items, 'and')];
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const bst = (form: TbPokemon) => form.stats.reduce((sum, s) => sum + s, 0);
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// ---------- What moves and abilities do (casual move data has no effect details) ----------

const MOVE_ROLES: Array<{ id: string; label: Text; moves: string[] }> = [
  {
    id: 'setup',
    label: ['fortalecimento', 'setup'],
    moves: [
      'swordsdance',
      'dragondance',
      'bulkup',
      'shellsmash',
      'howl',
      'nastyplot',
      'calmmind',
      'quiverdance',
      'growth',
      'coil',
      'curse',
      'irondefense',
      'amnesia',
      'agility',
      'rockpolish',
      'autotomize',
      'workup',
      'tailglow',
      'shiftgear',
      'victorydance',
      'tidyup',
      'bellydrum',
      'honeclaws',
      'cosmicpower',
      'geomancy',
      'clangoroussoul',
      'noretreat',
      'filletaway',
    ],
  },
  {
    id: 'status',
    label: ['status no rival', 'status on the foe'],
    moves: [
      'willowisp',
      'thunderwave',
      'toxic',
      'spore',
      'sleeppowder',
      'yawn',
      'hypnosis',
      'glare',
      'stunspore',
      'poisonpowder',
      'toxicthread',
      'lovelykiss',
      'darkvoid',
      'sing',
      'grasswhistle',
      'nuzzle',
    ],
  },
  {
    id: 'recovery',
    label: ['recuperação', 'recovery'],
    moves: [
      'recover',
      'roost',
      'slackoff',
      'softboiled',
      'milkdrink',
      'synthesis',
      'moonlight',
      'morningsun',
      'shoreup',
      'rest',
      'wish',
      'strengthsap',
      'healorder',
      'junglehealing',
      'lunarblessing',
      'leechseed',
    ],
  },
  {
    id: 'pivot',
    label: ['troca com ataque', 'pivoting'],
    moves: [
      'uturn',
      'voltswitch',
      'flipturn',
      'partingshot',
      'teleport',
      'batonpass',
      'shedtail',
      'chillyreception',
    ],
  },
];

type Weather = 'sand' | 'rain' | 'sun' | 'snow' | 'electric';
const WEATHER_NAME: Record<Weather, Text> = {
  sand: ['tempestade de areia', 'a sandstorm'],
  rain: ['chuva', 'rain'],
  sun: ['sol forte', 'harsh sunlight'],
  snow: ['neve ou granizo', 'snow or hail'],
  electric: ['Electric Terrain', 'Electric Terrain'],
};
/** Abilities that only work under a weather or terrain. */
const NEEDS_WEATHER: Record<string, Weather> = {
  sandveil: 'sand',
  sandrush: 'sand',
  sandforce: 'sand',
  swiftswim: 'rain',
  raindish: 'rain',
  hydration: 'rain',
  chlorophyll: 'sun',
  solarpower: 'sun',
  leafguard: 'sun',
  flowergift: 'sun',
  protosynthesis: 'sun',
  snowcloak: 'snow',
  slushrush: 'snow',
  icebody: 'snow',
  quarkdrive: 'electric',
};
const SETS_WEATHER: Record<Weather, { abilities: string[]; moves: string[] }> = {
  sand: { abilities: ['sandstream', 'sandspit'], moves: ['sandstorm'] },
  rain: { abilities: ['drizzle'], moves: ['raindance'] },
  sun: { abilities: ['drought', 'orichalcumpulse'], moves: ['sunnyday'] },
  snow: { abilities: ['snowwarning'], moves: ['hail', 'snowscape', 'chillyreception'] },
  electric: { abilities: ['electricsurge', 'hadronengine'], moves: ['electricterrain'] },
};
/** Abilities that barely matter in battle (or hurt), when another one is available. */
const WEAK_ABILITIES = new Set([
  'runaway',
  'honeygather',
  'pickup',
  'ballfetch',
  'illuminate',
  'klutz',
  'stall',
  'tangledfeet',
  'rivalry',
  'bigpecks',
  'keeneye',
  'stench',
  'truant',
  'slowstart',
  'defeatist',
]);

const CHOICE = new Set(['choiceband', 'choicespecs', 'choicescarf']);

type Side = 'physical' | 'special' | 'mixed';

interface Member {
  member: TeamMember;
  form: TbPokemon;
  moves: TbMove[];
  /** Damaging moves. */
  attacks: TbMove[];
  /** Attacking side, from its moves when it has some, otherwise from its stats. */
  side: Side;
  /** The side its stats favor clearly (20 points or more), if any. */
  statSide: Side;
}

function sideOf(form: TbPokemon, attacks: TbMove[]): Side {
  if (attacks.length >= 2) {
    const physical = attacks.filter((mv) => mv.category === 'Physical').length;
    const special = attacks.length - physical;
    return physical > special ? 'physical' : special > physical ? 'special' : 'mixed';
  }
  const [, atk, , spa] = form.stats;
  return atk > spa + 10 ? 'physical' : spa > atk + 10 ? 'special' : 'mixed';
}

export function teamVerdict(dex: TbDex, team: Team): Verdict | null {
  const members: Member[] = team.members.flatMap((member) => {
    const form = battleForm(dex, member);
    if (!form) return [];
    const moves = member.moves.map((id) => dex.moves[id]).filter(Boolean);
    const attacks = moves.filter((mv) => mv.category !== 'Status');
    const [, atk, , spa] = form.stats;
    const statSide: Side = atk >= spa + 20 ? 'physical' : spa >= atk + 20 ? 'special' : 'mixed';
    return [{ member, form, moves, attacks, side: sideOf(form, attacks), statSide }];
  });
  if (!members.length) return null;

  const strengths: Text[] = [];
  const weaknesses: Text[] = [];
  /** Tips with a priority: lower comes first. */
  const tips: Array<[number, Text]> = [];
  const tip = (priority: number, text: Text) => tips.push([priority, text]);
  const withMoves = members.filter((m) => m.moves.length);
  const abilityName = (id: string) => dex.abilities[id]?.name ?? id;

  // ---------- Power: base stat total and the attacking stat each one uses ----------
  const totals = members.map((m) => bst(m.form));
  const average = totals.reduce((a, b) => a + b, 0) / totals.length;
  const attackStat = (m: Member) =>
    m.side === 'physical'
      ? m.form.stats[1]
      : m.side === 'special'
        ? m.form.stats[3]
        : Math.max(m.form.stats[1], m.form.stats[3]);
  const averageAttack = members.reduce((sum, m) => sum + attackStat(m), 0) / members.length;
  const power = clamp(
    0.75 * (((average - 300) / 300) * 100) + 0.25 * (((averageAttack - 60) / 70) * 100),
  );
  const weakest = members.reduce((a, b) => (bst(b.form) < bst(a.form) ? b : a));
  const strongest = members.reduce((a, b) => (bst(b.form) > bst(a.form) ? b : a));
  if (average >= 520)
    strengths.push([
      `Atributos altos: média de ${Math.round(average)} de total base, com ${strongest.form.name} na frente (${bst(strongest.form)}).`,
      `High stats: an average base total of ${Math.round(average)}, led by ${strongest.form.name} (${bst(strongest.form)}).`,
    ]);
  const unevolved = members.filter((m) => m.form.nfe);
  if (unevolved.length) {
    const who = names(unevolved.map((m) => m.form.name));
    weaknesses.push([
      `${who[0]} ainda não ${unevolved.length > 1 ? 'estão' : 'está'} na forma final: vale evoluir quando der.`,
      `${who[1]} ${unevolved.length > 1 ? 'are' : 'is'} not fully evolved yet: evolve when you can.`,
    ]);
  } else if (bst(weakest.form) < average - 90 && members.length > 2)
    weaknesses.push([
      `${weakest.form.name} é o elo mais fraco (${bst(weakest.form)} de total base contra a média de ${Math.round(average)}).`,
      `${weakest.form.name} is the weakest link (${bst(weakest.form)} base total against an average of ${Math.round(average)}).`,
    ]);

  // ---------- Coverage: types hit super effectively, and same-type attacks ----------
  const damaging = members.flatMap((m) => m.attacks);
  const attackTypes = damaging.length
    ? [...new Set(damaging.map((mv) => mv.type))]
    : [...new Set(members.flatMap((m) => m.form.types))];
  const hit = dex.types.filter((defense) =>
    attackTypes.some((attack) => effectiveness(dex, attack, [defense]) > 1),
  );
  const missed = dex.types.filter((type) => !hit.includes(type));
  // With moves, a member without a same-type attack wastes its 50% bonus.
  const attackers = members.filter((m) => m.attacks.length);
  const withStab = attackers.filter((m) => m.attacks.some((mv) => m.form.types.includes(mv.type)));
  const stabShare = attackers.length ? withStab.length / attackers.length : 1;
  const coverage = clamp(((0.85 * hit.length) / dex.types.length) * 100 + 15 * stabShare);
  if (missed.length === 0)
    strengths.push([
      'Cobertura completa: o time acerta todos os tipos com vantagem.',
      'Full coverage: the team hits every type super effectively.',
    ]);
  else if (missed.length <= 3)
    strengths.push([
      `Boa cobertura: só ${both(missed)[0]} não ${missed.length > 1 ? 'levam' : 'leva'} dano super efetivo.`,
      `Good coverage: only ${both(missed)[1]} ${missed.length > 1 ? 'are' : 'is'} not hit super effectively.`,
    ]);
  else
    weaknesses.push([
      `Sem golpe super efetivo contra ${both(missed)[0]}.`,
      `No super effective move against ${both(missed)[1]}.`,
    ]);
  if (!damaging.length)
    tip(0, [
      'Escolha os golpes: a nota, a cobertura e as dicas ficam bem mais precisas com eles.',
      'Pick the moves: the score, coverage and tips get much sharper with them.',
    ]);
  // Too many attacks of one type across the team.
  const perType = new Map<string, number>();
  for (const mv of damaging) perType.set(mv.type, (perType.get(mv.type) ?? 0) + 1);
  const [crowded, crowdedCount = 0] =
    [...perType].sort((a, b) => b[1] - a[1]).find(([, n]) => n >= 5) ?? [];
  if (crowded)
    tip(4, [
      `${crowdedCount} golpes de ${pt(crowded)} no time: troque algum por um tipo que cubra ${missed.length ? both(missed.slice(0, 3))[0] : 'outros alvos'}.`,
      `${crowdedCount} ${crowded} moves on the team: swap one for a type that covers ${missed.length ? both(missed.slice(0, 3))[1] : 'other targets'}.`,
    ]);

  // ---------- Defense: holes, stacked weaknesses, 4× weaknesses and immunities ----------
  const chart = defensiveChart(dex, team);
  // Chart values follow team order (members without data count as neutral).
  const nameAt = (i: number) => battleForm(dex, team.members[i])?.name;
  const membersWhere = (values: number[], test: (v: number) => boolean) =>
    values.flatMap((v, i) => (test(v) && nameAt(i) ? [nameAt(i)!] : []));
  const holes = chart.filter((row) => row.problem).sort((a, b) => b.weak - a.weak);
  for (const row of holes.slice(0, 3)) {
    const weak = names(membersWhere(row.values, (v) => v > 1));
    weaknesses.push([
      `${pt(row.type)} é um problema: ${weak[0]} ${row.weak > 1 ? 'tomam' : 'toma'} dano dobrado e ${row.resist ? 'pouca gente resiste' : 'ninguém resiste'}.`,
      `${row.type} is a problem: ${weak[1]} take double damage and ${row.resist ? 'few resist it' : 'nobody resists it'}.`,
    ]);
  }
  // Three or more weak to the same type: even with someone to switch in, it adds up.
  const stacked = chart.filter((row) => !row.problem && row.weak >= 3);
  for (const row of stacked.slice(0, 2)) {
    const weak = names(membersWhere(row.values, (v) => v > 1));
    weaknesses.push([
      `Fraquezas acumuladas: ${row.weak} Pokémon tomam dano dobrado de ${pt(row.type)} (${weak[0]}). Quem resiste vai ter que entrar muitas vezes.`,
      `Stacked weaknesses: ${row.weak} Pokémon take double damage from ${row.type} (${weak[1]}). Whoever resists it will have to switch in a lot.`,
    ]);
  }
  const quad = members.flatMap((m) => {
    const types = chart
      .filter((row) => row.values[team.members.indexOf(m.member)] >= 4)
      .map((row) => row.type);
    return types.length ? [{ name: m.form.name, types }] : [];
  });
  if (quad.length) {
    const pairs = quad.map((q): Text => [
      `${q.name} (${q.types.map(pt).join(', ')})`,
      `${q.name} (${q.types.join(', ')})`,
    ]);
    weaknesses.push([
      `Fraqueza quádrupla (4×): ${list(
        pairs.map((p) => p[0]),
        'e',
      )}. Um golpe desses costuma nocautear de uma vez.`,
      `Quadruple weakness (4×): ${list(
        pairs.map((p) => p[1]),
        'and',
      )}. One such hit usually knocks out.`,
    ]);
  }
  const worst = Math.max(...chart.map((row) => row.weak));
  const defense = clamp(
    100 -
      holes.length * 15 -
      stacked.length * 6 -
      quad.length * 4 -
      Math.max(0, worst - 2) * 8 +
      Math.min(10, chart.filter((row) => row.values.some((v) => v === 0)).length * 2),
  );
  if (!holes.length && members.length >= 3)
    strengths.push([
      'Defesa bem distribuída: nenhum tipo acerta metade do time sem resposta.',
      'Well spread defense: no type hits half the team unanswered.',
    ]);
  // Immunities, saying who has each one and whether it comes from the ability.
  const immune = chart
    .map((row) => {
      const who = row.values.flatMap((v, i) => {
        const member = team.members[i];
        const form = battleForm(dex, member);
        if (v !== 0 || !form) return [];
        const byAbility = effectiveness(dex, row.type, form.types) !== 0;
        return [{ name: form.name, ability: byAbility ? abilityName(member.ability) : '' }];
      });
      return { type: row.type, who };
    })
    .filter((row) => row.who.length);
  if (immune.length >= 2) {
    const part = (row: (typeof immune)[number], lang: 0 | 1) => {
      const type = lang ? row.type : pt(row.type);
      const people = list(
        row.who.map((w) =>
          w.ability ? `${w.name}, ${lang ? 'thanks to' : 'pela habilidade'} ${w.ability}` : w.name,
        ),
        lang ? 'and' : 'e',
      );
      return `${type} (${people})`;
    };
    strengths.push([
      `Imunidades: ${immune.map((row) => part(row, 0)).join('; ')}. Boas trocas contra esses ataques.`,
      `Immunities: ${immune.map((row) => part(row, 1)).join('; ')}. Safe switches when the foe uses those types.`,
    ]);
  }

  // ---------- Balance: attacking sides, Speed, repeated types and strategies ----------
  const physical = members.filter((m) => m.side === 'physical').length;
  const special = members.filter((m) => m.side === 'special').length;
  const mixed = members.filter((m) => m.side === 'mixed').length;
  const fast = members.filter((m) => m.form.stats[5] >= 100);
  const slow = members.filter((m) => m.form.stats[5] <= 50);
  const priority = members.filter((m) => m.attacks.some((mv) => mv.priority > 0));
  let balance = 100;
  if (members.length >= 4 && (physical + mixed === 0 || special + mixed === 0)) {
    balance -= 25;
    const side = physical + mixed === 0 ? ['especial', 'special'] : ['físico', 'physical'];
    weaknesses.push([
      `Ataque só ${side[0]}: um Pokémon com defesa ${side[0] === 'físico' ? 'física' : 'especial'} alta segura o time inteiro.`,
      `Only ${side[1]} attackers: one Pokémon with high ${side[1] === 'physical' ? 'Defense' : 'Special Defense'} walls the whole team.`,
    ]);
  } else if (physical && special && members.length >= 4)
    strengths.push([
      `Ataque misto: ${physical} ${plural(physical, 'físico', 'físicos')} e ${special} ${plural(special, 'especial', 'especiais')}${mixed ? ` (mais ${mixed} que ${plural(mixed, 'faz', 'fazem')} os dois)` : ''}, difícil de segurar com uma defesa só.`,
      `Mixed offense: ${physical} physical and ${special} special${mixed ? ` (plus ${mixed} doing both)` : ''}, hard to wall with one defense.`,
    ]);
  if (members.length >= 4 && !fast.length) {
    balance -= priority.length ? 10 : 20;
    const backup = names(priority.map((m) => m.form.name));
    weaknesses.push(
      priority.length
        ? [
            `Nenhum Pokémon rápido (100 de Velocidade base ou mais); ainda bem que ${backup[0]} ${priority.length > 1 ? 'têm' : 'tem'} golpe de prioridade.`,
            `No fast Pokémon (100 base Speed or more); luckily ${backup[1]} ${priority.length > 1 ? 'have' : 'has'} a priority move.`,
          ]
        : [
            'Nenhum Pokémon rápido (100 de Velocidade base ou mais): o time quase sempre ataca depois.',
            'No fast Pokémon (100 base Speed or more): the team almost always moves second.',
          ],
    );
  } else if (fast.length >= 2) {
    const who = names(fast.map((m) => m.form.name));
    strengths.push([
      `Velocidade: ${who[0]} costumam atacar primeiro.`,
      `Speed: ${who[1]} usually move first.`,
    ]);
  }
  if (slow.length >= 3) balance -= 10;
  const typeCount = new Map<string, string[]>();
  for (const m of members)
    for (const t of m.form.types) typeCount.set(t, [...(typeCount.get(t) ?? []), m.form.name]);
  for (const [type, who] of typeCount)
    if (who.length >= 3) {
      balance -= 15;
      weaknesses.push([
        `${who.length} Pokémon do tipo ${pt(type)} (${list(who, 'e')}): as mesmas fraquezas se somam.`,
        `${who.length} ${type}-type Pokémon (${list(who, 'and')}): the same weaknesses stack.`,
      ]);
    }
  // Strategies beyond attacking: boosting, status, healing and pivoting.
  if (withMoves.length >= 3) {
    const roles = MOVE_ROLES.map((role) => ({
      ...role,
      who: members.filter((m) => m.member.moves.some((id) => role.moves.includes(id))),
    })).filter((role) => role.who.length);
    const part = (role: (typeof roles)[number], lang: 0 | 1) =>
      `${role.label[lang]} (${list(
        role.who.map((m) => m.form.name),
        lang ? 'and' : 'e',
      )})`;
    if (roles.length >= 2)
      strengths.push([
        `Mais que ataque: ${list(
          roles.map((r) => part(r, 0)),
          'e',
        )}.`,
        `More than attacks: ${list(
          roles.map((r) => part(r, 1)),
          'and',
        )}.`,
      ]);
    else if (!roles.length && withMoves.length >= 4) {
      balance -= 5;
      tip(3, [
        'Todos os golpes são de dano: um de status (Will-O-Wisp, Thunder Wave) ou de fortalecimento (Swords Dance, Calm Mind) ajuda muito contra líderes e Pokémon mais fortes.',
        'Every move deals damage: a status move (Will-O-Wisp, Thunder Wave) or a setup move (Swords Dance, Calm Mind) helps a lot against leaders and stronger Pokémon.',
      ]);
    }
  }

  // ---------- Build: moves, ability, nature and item of each member ----------
  const field = (weather: Weather) =>
    members.some(
      (m) =>
        SETS_WEATHER[weather].abilities.includes(m.member.ability) ||
        m.member.moves.some((id) => SETS_WEATHER[weather].moves.includes(id)),
    );
  const freeSlots: string[] = [];
  const buildScores = members.map((m) => {
    const { member, form, moves, attacks } = m;
    const name = form.name;
    let score = (Math.min(4, moves.length) / 4) * 30;

    // Moves: same-type attack, the right attacking side, enough power.
    if (attacks.length) {
      const stab = attacks.some((mv) => form.types.includes(mv.type));
      if (stab) score += 15;
      else if (moves.length >= 2)
        tip(1, [
          `${name} não tem golpe do próprio tipo (${form.types.map(pt).join('/')}): eles dão 50% a mais de dano.`,
          `${name} has no move of its own type (${form.types.join('/')}): those deal 50% more damage.`,
        ]);
      const wrong =
        m.statSide === 'physical'
          ? attacks.filter((mv) => mv.category === 'Special')
          : m.statSide === 'special'
            ? attacks.filter((mv) => mv.category === 'Physical')
            : [];
      if (attacks.length >= 2 && wrong.length * 2 > attacks.length) {
        const [, atk, , spa] = form.stats;
        const strong = m.statSide === 'physical';
        tip(1, [
          `${name} tem ${strong ? `Ataque ${atk}` : `Ataque Especial ${spa}`} contra ${strong ? `Ataque Especial ${spa}` : `Ataque ${atk}`}, mas ${wrong.length === attacks.length ? 'todos os golpes de ataque são' : `${wrong.length} dos golpes são`} ${strong ? 'especiais' : 'físicos'}: troque por golpes ${strong ? 'físicos' : 'especiais'}.`,
          `${name} has ${strong ? `${atk} Attack` : `${spa} Sp. Atk`} against ${strong ? `${spa} Sp. Atk` : `${atk} Attack`}, but ${wrong.length === attacks.length ? 'all its attacks are' : `${wrong.length} of its moves are`} ${strong ? 'special' : 'physical'}: use ${strong ? 'physical' : 'special'} moves instead.`,
        ]);
      } else score += 15;
      // Variable-power moves (Low Kick, Gyro Ball) have power 0 in the data: skip them.
      const powered = attacks.filter((mv) => mv.power > 0);
      const avgPower = powered.reduce((s, mv) => s + mv.power, 0) / (powered.length || 1);
      if (powered.length >= 2 && avgPower < 60)
        tip(3, [
          `Os golpes de ${name} são fracos (poder médio ${Math.round(avgPower)}): as sugestões na ficha dele mostram opções mais fortes.`,
          `${name}'s moves are weak (average power ${Math.round(avgPower)}): the suggestions on its card show stronger options.`,
        ]);
      // All attacks of one type: anything resisting it walls this member.
      const types = [...new Set(attacks.map((mv) => mv.type))];
      if (attacks.length >= 3 && types.length === 1) {
        const resisted = dex.types.filter((d) => effectiveness(dex, types[0], [d]) < 1);
        tip(3, [
          `${name} só ataca com ${pt(types[0])}: ${both(resisted)[0]} ${resisted.length > 1 ? 'seguram' : 'segura'} ele. Um golpe de outro tipo resolve.`,
          `${name} only attacks with ${types[0]}: ${both(resisted)[1]} wall it. A move of another type fixes that.`,
        ]);
      }
    }
    if (moves.length && moves.length < 4) freeSlots.push(name);

    // Ability: one that never works on this team, when a better one is available.
    if (dex.noAbilities || !member.ability) score += 10;
    else {
      const ability = member.ability;
      const weather = NEEDS_WEATHER[ability];
      const other = form.abilities.find(
        (id) => id !== ability && !WEAK_ABILITIES.has(id) && !NEEDS_WEATHER[id],
      );
      const unusedWeather =
        weather &&
        !field(weather) &&
        !(ability === 'protosynthesis' && member.item === 'boosterenergy') &&
        !(ability === 'quarkdrive' && member.item === 'boosterenergy');
      if (unusedWeather) {
        const booster =
          (ability === 'protosynthesis' || ability === 'quarkdrive') && dex.items.boosterenergy;
        const fix: Text = other
          ? [`${abilityName(other)} ajuda sempre.`, `${abilityName(other)} always helps.`]
          : booster
            ? ['Segure uma Booster Energy para ativá-la.', 'Hold Booster Energy to trigger it.']
            : [
                `Alguém que provoque ${WEATHER_NAME[weather][0]} ativaria.`,
                `A teammate that sets ${WEATHER_NAME[weather][1]} would turn it on.`,
              ];
        tip(other ? 2 : 5, [
          `${name}: ${abilityName(ability)} só funciona com ${WEATHER_NAME[weather][0]}, e ninguém no time ${weather === 'electric' ? 'o cria' : 'provoca'}. ${fix[0]}`,
          `${name}: ${abilityName(ability)} only works in ${WEATHER_NAME[weather][1]}, and nobody on the team sets it. ${fix[1]}`,
        ]);
        if (!other) score += 5;
      } else if (WEAK_ABILITIES.has(ability) && other)
        tip(2, [
          `${name}: ${abilityName(ability)} quase não ajuda em batalha; ${abilityName(other)} é melhor.`,
          `${name}: ${abilityName(ability)} barely helps in battle; ${abilityName(other)} is better.`,
        ]);
      else score += 10;
    }

    // Nature: one that lowers the attacking stat it uses (or Speed on a fast attacker).
    if (dex.noNatures) score += 15;
    else {
      const [, minus] = NATURES[member.nature] ?? [null, null];
      const uses = m.side === 'mixed' ? m.statSide : m.side;
      const hurts =
        (minus === 'atk' && uses === 'physical') ||
        (minus === 'spa' && uses === 'special') ||
        (minus === 'spe' && form.stats[5] >= 90);
      const nature = member.nature[0].toUpperCase() + member.nature.slice(1);
      const better = suggestNature(form);
      if (hurts) {
        const stat: Text =
          minus === 'atk'
            ? ['o Ataque', 'Attack']
            : minus === 'spa'
              ? ['o Ataque Especial', 'Sp. Atk']
              : ['a Velocidade', 'Speed'];
        tip(1, [
          `A natureza ${nature} reduz ${stat[0]} de ${name}, que precisa ${minus === 'spe' ? 'dela' : 'dele'}: ${better[0].toUpperCase() + better.slice(1)} combina mais.`,
          `${nature} nature lowers ${name}'s ${stat[1]}, which it needs: ${better[0].toUpperCase() + better.slice(1)} fits better.`,
        ]);
      } else score += 15;
    }

    // Item: one that works against its own moves.
    if (dex.noItems) score += 15;
    else if (!member.item) score += 7;
    else {
      const item = dex.items[member.item]?.name ?? member.item;
      const status = moves.filter((mv) => mv.category === 'Status');
      const boosted = Object.entries(TYPE_ITEMS).find(([, id]) => id === member.item)?.[0];
      let problem: Text | null = null;
      if ((CHOICE.has(member.item) || member.item === 'assaultvest') && status.length)
        problem = CHOICE.has(member.item)
          ? [
              `${item} prende ${name} em um golpe só, e ${status[0].name} é de status: tire os golpes de status ou troque o item.`,
              `${item} locks ${name} into one move, and ${status[0].name} is a status move: drop the status moves or change the item.`,
            ]
          : [
              `Com ${item}, ${name} não pode usar golpes de status como ${status[0].name}.`,
              `With ${item}, ${name} can't use status moves like ${status[0].name}.`,
            ];
      else if (
        (member.item === 'choiceband' && m.side === 'special') ||
        (member.item === 'choicespecs' && m.side === 'physical')
      )
        problem = [
          `${item} fortalece golpes ${member.item === 'choiceband' ? 'físicos' : 'especiais'}, mas ${name} ataca mais com golpes ${member.item === 'choiceband' ? 'especiais' : 'físicos'}.`,
          `${item} boosts ${member.item === 'choiceband' ? 'physical' : 'special'} moves, but ${name} mostly uses ${member.item === 'choiceband' ? 'special' : 'physical'} ones.`,
        ];
      else if (boosted && attacks.length >= 2 && !attacks.some((mv) => mv.type === boosted))
        problem = [
          `${item} fortalece golpes de ${pt(boosted)}, e ${name} não tem nenhum.`,
          `${item} boosts ${boosted} moves, and ${name} has none.`,
        ];
      if (problem) tip(1, problem);
      else score += 15;
    }
    return clamp(score);
  });
  if (!dex.noItems && members.length >= 3 && members.every((m) => !m.member.item))
    tip(2, [
      'Ninguém segura item: Leftovers, Life Orb ou um item do tipo do golpe principal dão uma boa vantagem (veja as sugestões na ficha de cada um).',
      'Nobody holds an item: Leftovers, Life Orb or an item for the main attacking type give a real edge (see the suggestions on each card).',
    ]);
  if (freeSlots.length) {
    const who = names(freeSlots);
    tip(6, [
      `${who[0]} ainda ${freeSlots.length > 1 ? 'têm' : 'tem'} golpes livres.`,
      `${who[1]} still ${freeSlots.length > 1 ? 'have' : 'has'} free move slots.`,
    ]);
  }
  const build = clamp(buildScores.reduce((a, b) => a + b, 0) / buildScores.length);

  if (members.length < 6)
    tip(5, [
      `Faltam ${6 - members.length} ${6 - members.length > 1 ? 'vagas' : 'vaga'}: as sugestões de parceiros mostram quem tapa os buracos.`,
      `${6 - members.length} ${6 - members.length > 1 ? 'slots are' : 'slot is'} open: the partner suggestions show who fills the gaps.`,
    ]);
  const weakTo = [...holes, ...stacked].map((h) => h.type);
  if (weakTo.length)
    tip(4, [
      `Procure um parceiro que resista a ${both(weakTo)[0]}.`,
      `Look for a partner that resists ${both(weakTo)[1]}.`,
    ]);

  balance = clamp(balance);
  // A team of fewer than six can't score full marks.
  const size = Math.min(1, members.length / 6);
  const total = clamp(
    (0.28 * power + 0.2 * coverage + 0.25 * defense + 0.12 * balance + 0.15 * build) *
      (0.6 + 0.4 * size),
  );
  // Strong numbers with several setup mistakes are not a champion team yet.
  const fixes = tips.filter(([priority]) => priority <= 2).length;
  const headline: Text =
    total >= 85 && fixes >= 2
      ? [
          'Time forte, mas com ajustes de montagem para fazer (veja as dicas).',
          'A strong team, with build fixes to make (see the tips).',
        ]
      : total >= 85
        ? [
            'Time de campeão: forte, equilibrado e sem buracos sérios.',
            'A champion team: strong, balanced and with no serious holes.',
          ]
        : total >= 70
          ? [
              'Time sólido: dá conta da maior parte da jornada.',
              'A solid team: it handles most of the journey.',
            ]
          : total >= 55
            ? ['Bom começo, mas com buracos para tapar.', 'A good start, with gaps to fill.']
            : ['Precisa de reforço antes da liga.', 'It needs backup before the league.'];

  return {
    total,
    power,
    coverage,
    defense,
    balance,
    build,
    headline,
    strengths,
    weaknesses: weaknesses.slice(0, 6),
    tips: tips
      .sort((a, b) => a[0] - b[0])
      .map(([, text]) => text)
      .slice(0, 6),
  };
}
