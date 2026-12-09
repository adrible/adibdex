import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import type { TbDex, TbPokemon } from './data';
import { defensiveChart, effectiveness } from './analysis';
import { battleForm, type Team } from './team';

/*
 * "What I think of your team": a rating like Mestre Pokémon's (power, coverage, defense,
 * balance) and plain-language remarks on what works, what doesn't and what to try. Casual
 * teams have no levels or training, so it reads base stats, types and moves.
 */

export type Text = [string, string];

export interface Verdict {
  /** 0 to 100. */
  total: number;
  power: number;
  coverage: number;
  defense: number;
  balance: number;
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
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const bst = (form: TbPokemon) => form.stats.reduce((sum, s) => sum + s, 0);

export function teamVerdict(dex: TbDex, team: Team): Verdict | null {
  const members = team.members
    .map((member) => ({ member, form: battleForm(dex, member) }))
    .filter((m): m is { member: (typeof team.members)[number]; form: TbPokemon } => !!m.form);
  if (!members.length) return null;

  const strengths: Text[] = [];
  const weaknesses: Text[] = [];
  const tips: Text[] = [];

  // Power: average base stat total, 300 (weak) to 600 (legendary level).
  const totals = members.map((m) => bst(m.form));
  const average = totals.reduce((a, b) => a + b, 0) / totals.length;
  const power = clamp(((average - 300) / 300) * 100);
  const weakest = members.reduce((a, b) => (bst(b.form) < bst(a.form) ? b : a));
  const strongest = members.reduce((a, b) => (bst(b.form) > bst(a.form) ? b : a));
  if (average >= 520)
    strengths.push([
      `Atributos altos: média de ${Math.round(average)} de total base, com ${strongest.form.name} na frente (${bst(strongest.form)}).`,
      `High stats: an average base total of ${Math.round(average)}, led by ${strongest.form.name} (${bst(strongest.form)}).`,
    ]);
  const unevolved = members.filter((m) => m.form.nfe);
  if (unevolved.length)
    weaknesses.push([
      `${list(
        unevolved.map((m) => m.form.name),
        'e',
      )} ainda não ${unevolved.length > 1 ? 'estão' : 'está'} na forma final: vale evoluir quando der.`,
      `${list(
        unevolved.map((m) => m.form.name),
        'and',
      )} ${unevolved.length > 1 ? 'are' : 'is'} not fully evolved yet: evolve when you can.`,
    ]);
  else if (bst(weakest.form) < average - 90 && members.length > 2)
    weaknesses.push([
      `${weakest.form.name} é o elo mais fraco (${bst(weakest.form)} de total base contra a média de ${Math.round(average)}).`,
      `${weakest.form.name} is the weakest link (${bst(weakest.form)} base total against an average of ${Math.round(average)}).`,
    ]);

  // Coverage: types hit super effectively by the damaging moves (or, without moves, by the
  // members' own types).
  const damaging = members.flatMap((m) =>
    m.member.moves.map((id) => dex.moves[id]).filter((mv) => mv && mv.category !== 'Status'),
  );
  const attackTypes = damaging.length
    ? [...new Set(damaging.map((mv) => mv.type))]
    : [...new Set(members.flatMap((m) => m.form.types))];
  const hit = dex.types.filter((defense) =>
    attackTypes.some((attack) => effectiveness(dex, attack, [defense]) > 1),
  );
  const missed = dex.types.filter((type) => !hit.includes(type));
  const coverage = clamp((hit.length / dex.types.length) * 100);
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
    tips.push([
      'Escolha os golpes: a cobertura e as dicas ficam mais precisas com eles.',
      'Pick the moves: coverage and tips get sharper with them.',
    ]);

  // Defense: types that hit two or more members hard with nobody to take them.
  const chart = defensiveChart(dex, team);
  const holes = chart.filter((row) => row.problem);
  const immunities = chart.filter((row) => row.values.some((v) => v === 0)).map((r) => r.type);
  const worst = Math.max(...chart.map((row) => row.weak));
  const defense = clamp(100 - holes.length * 18 - Math.max(0, worst - 2) * 10);
  for (const row of holes.sort((a, b) => b.weak - a.weak).slice(0, 3)) {
    // Chart values follow team order (members without data count as neutral).
    const weak = team.members
      .map((m, i) => (row.values[i] > 1 ? battleForm(dex, m)?.name : undefined))
      .filter((name): name is string => !!name);
    weaknesses.push([
      `${pt(row.type)} é um problema: ${list(weak, 'e')} ${weak.length > 1 ? 'tomam' : 'toma'} dano dobrado e ${row.resist ? 'pouca gente resiste' : 'ninguém resiste'}.`,
      `${row.type} is a problem: ${list(weak, 'and')} take double damage and ${row.resist ? 'few resist it' : 'nobody resists it'}.`,
    ]);
  }
  if (!holes.length && members.length >= 3)
    strengths.push([
      'Defesa bem distribuída: nenhum tipo acerta metade do time sem resposta.',
      'Well spread defense: no type hits half the team unanswered.',
    ]);
  if (immunities.length >= 2)
    strengths.push([
      `Imunidades a ${both(immunities.slice(0, 4))[0]}, ótimas para trocar no ataque certo.`,
      `Immunities to ${both(immunities.slice(0, 4))[1]}, great to switch into.`,
    ]);

  // Balance: physical and special attackers, fast and slow members, repeated types.
  const physical = members.filter((m) => m.form.stats[1] > m.form.stats[3] + 10).length;
  const special = members.filter((m) => m.form.stats[3] > m.form.stats[1] + 10).length;
  const fast = members.filter((m) => m.form.stats[5] >= 100);
  const slow = members.filter((m) => m.form.stats[5] <= 50);
  let balance = 100;
  if (members.length >= 4 && (physical === 0 || special === 0)) {
    balance -= 25;
    const side = physical === 0 ? ['especial', 'special'] : ['físico', 'physical'];
    weaknesses.push([
      `Ataque só ${side[0]}: um Pokémon com defesa ${side[0] === 'físico' ? 'física' : 'especial'} alta segura o time inteiro.`,
      `Only ${side[1]} attackers: one Pokémon with high ${side[1] === 'physical' ? 'Defense' : 'Special Defense'} walls the whole team.`,
    ]);
  } else if (physical && special && members.length >= 4)
    strengths.push([
      `Ataque misto: ${physical} ${physical > 1 ? 'físicos' : 'físico'} e ${special} ${special > 1 ? 'especiais' : 'especial'}, difícil de segurar com uma defesa só.`,
      `Mixed offense: ${physical} physical and ${special} special, hard to wall with one defense.`,
    ]);
  if (members.length >= 4 && !fast.length) {
    balance -= 20;
    weaknesses.push([
      'Nenhum Pokémon rápido (100 de Velocidade base ou mais): o time quase sempre ataca depois.',
      'No fast Pokémon (100 base Speed or more): the team almost always moves second.',
    ]);
  } else if (fast.length >= 2)
    strengths.push([
      `Velocidade: ${list(
        fast.map((m) => m.form.name),
        'e',
      )} costumam atacar primeiro.`,
      `Speed: ${list(
        fast.map((m) => m.form.name),
        'and',
      )} usually move first.`,
    ]);
  if (slow.length >= 3) balance -= 10;
  const typeCount = new Map<string, string[]>();
  for (const m of members)
    for (const t of m.form.types) typeCount.set(t, [...(typeCount.get(t) ?? []), m.form.name]);
  for (const [type, names] of typeCount)
    if (names.length >= 3) {
      balance -= 15;
      weaknesses.push([
        `${names.length} Pokémon do tipo ${pt(type)} (${list(names, 'e')}): as mesmas fraquezas se somam.`,
        `${names.length} ${type}-type Pokémon (${list(names, 'and')}): the same weaknesses stack.`,
      ]);
    }

  // Moves: members without moves of their own type.
  for (const { member, form } of members) {
    const moves = member.moves.map((id) => dex.moves[id]).filter(Boolean);
    if (moves.length < 2) continue;
    const stab = moves.some((mv) => mv.category !== 'Status' && form.types.includes(mv.type));
    if (!stab)
      tips.push([
        `${form.name} não tem golpe do próprio tipo (${form.types.map(pt).join('/')}): ele dá 50% a mais de dano.`,
        `${form.name} has no move of its own type (${form.types.join('/')}): those deal 50% more damage.`,
      ]);
    if (moves.length < 4)
      tips.push([
        `${form.name} ainda tem ${4 - moves.length} ${4 - moves.length > 1 ? 'golpes livres' : 'golpe livre'}.`,
        `${form.name} still has ${4 - moves.length} free move ${4 - moves.length > 1 ? 'slots' : 'slot'}.`,
      ]);
  }
  if (members.length < 6)
    tips.push([
      `Faltam ${6 - members.length} ${6 - members.length > 1 ? 'vagas' : 'vaga'}: as sugestões de parceiros mostram quem tapa os buracos.`,
      `${6 - members.length} ${6 - members.length > 1 ? 'slots are' : 'slot is'} open: the partner suggestions show who fills the gaps.`,
    ]);
  if (holes.length)
    tips.push([
      `Procure um parceiro que resista a ${both(holes.map((h) => h.type))[0]}.`,
      `Look for a partner that resists ${both(holes.map((h) => h.type))[1]}.`,
    ]);

  balance = clamp(balance);
  // A team of fewer than six can't score full marks.
  const size = Math.min(1, members.length / 6);
  const total = clamp(
    (0.35 * power + 0.25 * coverage + 0.25 * defense + 0.15 * balance) * (0.6 + 0.4 * size),
  );
  const headline: Text =
    total >= 85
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
    headline,
    strengths,
    weaknesses,
    tips: tips.slice(0, 5),
  };
}
