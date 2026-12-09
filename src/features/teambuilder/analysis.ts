import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import type { TbDex, TbPokemon, TbUsage } from './data';
import { battleForm, calcStats, type Team, type TeamMember } from './team';

/** Damage multiplier of an attacking type against a list of defending types. */
export function effectiveness(dex: TbDex, attack: string, defense: string[]) {
  const row = dex.chart[attack];
  return defense.reduce((m, type) => m * (row?.[dex.types.indexOf(type)] ?? 1), 1);
}

/** Abilities that change what a Pokémon takes from a type (common competitive ones). */
const ABILITY_IMMUNITY: Record<string, string> = {
  levitate: 'Ground',
  flashfire: 'Fire',
  waterabsorb: 'Water',
  stormdrain: 'Water',
  dryskin: 'Water',
  voltabsorb: 'Electric',
  lightningrod: 'Electric',
  motordrive: 'Electric',
  sapsipper: 'Grass',
  eartheater: 'Ground',
  wellbakedbody: 'Fire',
};

export function defensiveMultiplier(dex: TbDex, attack: string, form: TbPokemon, ability: string) {
  if (ABILITY_IMMUNITY[ability] === attack) return 0;
  let m = effectiveness(dex, attack, form.types);
  if (ability === 'thickfat' && (attack === 'Fire' || attack === 'Ice')) m /= 2;
  if (ability === 'heatproof' && attack === 'Fire') m /= 2;
  if (ability === 'purifyingsalt' && attack === 'Ghost') m /= 2;
  if (ability === 'waterbubble' && attack === 'Fire') m /= 2;
  return m;
}

export interface TypeRow {
  type: string;
  /** Multiplier per member, in team order. */
  values: number[];
  weak: number;
  resist: number;
  /** Weak members with nobody resisting or immune: a hole in the team. */
  problem: boolean;
}

export function defensiveChart(dex: TbDex, team: Team): TypeRow[] {
  const forms = team.members.map((m) => [battleForm(dex, m), m.ability] as const);
  return dex.types.map((type) => {
    const values = forms.map(([form, ability]) =>
      form ? defensiveMultiplier(dex, type, form, ability) : 1,
    );
    const weak = values.filter((v) => v > 1).length;
    const resist = values.filter((v) => v < 1).length;
    return { type, values, weak, resist, problem: weak >= 2 && weak > resist };
  });
}

/** Attacking types covered super effectively by the damaging moves of the team. */
export function offensiveCoverage(dex: TbDex, team: Team) {
  const moveTypes = new Set(
    team.members
      .flatMap((m) =>
        m.moves.map((id) => dex.moves[id]).filter((mv) => mv && mv.category !== 'Status'),
      )
      .map((mv) => mv.type),
  );
  return dex.types.map((defense) => {
    const by = [...moveTypes].filter((attack) => effectiveness(dex, attack, [defense]) > 1);
    return { type: defense, by };
  });
}

export interface Role {
  id: string;
  label: [string, string];
  doubles?: boolean;
  singles?: boolean;
  members: number[];
}

const SPEED_CONTROL = [
  'tailwind',
  'trickroom',
  'icywind',
  'electroweb',
  'thunderwave',
  'scaryface',
  'rocktomb',
  'glare',
  'nuzzle',
  'bulldoze',
];
const SUPPORT = [
  'helpinghand',
  'wideguard',
  'quickguard',
  'allyswitch',
  'reflect',
  'lightscreen',
  'auroraveil',
];
const SETTERS = [
  'drought',
  'drizzle',
  'sandstream',
  'snowwarning',
  'electricsurge',
  'grassysurge',
  'psychicsurge',
  'mistysurge',
  'megasol',
];
const HAZARDS = ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'];
const REMOVAL = ['rapidspin', 'defog', 'mortalspin', 'tidyup', 'courtchange'];

type RoleTest = (dex: TbDex, member: TeamMember) => boolean;
const hasMove =
  (ids: string[]): RoleTest =>
  (_, m) =>
    m.moves.some((id) => ids.includes(id));
const hasAbility =
  (ids: string[]): RoleTest =>
  (_, m) =>
    ids.includes(m.ability);
const anyMove =
  (test: (move: NonNullable<TbDex['moves'][string]>) => boolean): RoleTest =>
  (dex, m) =>
    m.moves.some((id) => dex.moves[id] && test(dex.moves[id]));

const ROLE_TESTS: Array<Omit<Role, 'members'> & { test: RoleTest }> = [
  { id: 'fakeout', label: ['Fake Out', 'Fake Out'], doubles: true, test: hasMove(['fakeout']) },
  {
    id: 'speed',
    label: ['Controle de velocidade', 'Speed control'],
    test: hasMove(SPEED_CONTROL),
  },
  {
    id: 'redirect',
    label: ['Redirecionamento', 'Redirection'],
    doubles: true,
    test: (dex, m) =>
      hasMove(['followme', 'ragepowder'])(dex, m) ||
      hasAbility(['lightningrod', 'stormdrain'])(dex, m),
  },
  { id: 'intimidate', label: ['Intimidate', 'Intimidate'], test: hasAbility(['intimidate']) },
  {
    id: 'spread',
    label: ['Ataque em área', 'Spread attack'],
    doubles: true,
    test: anyMove((mv) => mv.power > 0 && /^all(Adjacent|AdjacentFoes)$/.test(mv.target)),
  },
  {
    id: 'priority',
    label: ['Prioridade', 'Priority'],
    test: anyMove((mv) => mv.power > 0 && mv.priority > 0),
  },
  { id: 'support', label: ['Suporte', 'Support'], doubles: true, test: hasMove(SUPPORT) },
  {
    id: 'field',
    label: ['Clima ou terreno', 'Weather or terrain'],
    test: (dex, m) =>
      hasAbility(SETTERS)(dex, m) || anyMove((mv) => !!(mv.weather || mv.terrain))(dex, m),
  },
  {
    id: 'setup',
    label: ['Fortalecimento', 'Setup'],
    test: anyMove(
      (mv) =>
        mv.category === 'Status' &&
        mv.target === 'self' &&
        Object.values(mv.boosts ?? {}).some((n) => n > 0),
    ),
  },
  { id: 'pivot', label: ['Troca com ataque', 'Pivot'], test: anyMove((mv) => !!mv.pivot) },
  {
    id: 'recovery',
    label: ['Recuperação', 'Recovery'],
    singles: true,
    test: anyMove((mv) => !!mv.heal && mv.category === 'Status'),
  },
  { id: 'hazards', label: ['Armadilhas', 'Hazards'], singles: true, test: hasMove(HAZARDS) },
  {
    id: 'removal',
    label: ['Remoção de armadilhas', 'Hazard removal'],
    singles: true,
    test: hasMove(REMOVAL),
  },
];

export function teamRoles(dex: TbDex, team: Team): Role[] {
  // Casual move data has no effect details, so roles are a competitive analysis only.
  if (team.mode === 'casual') return [];
  const doubles = team.format === 'vgc';
  return ROLE_TESTS.filter((role) => (doubles ? !role.singles : !role.doubles)).map(
    ({ test, ...role }) => ({
      ...role,
      members: team.members.flatMap((m, i) => (test(dex, m) ? [i] : [])),
    }),
  );
}

export interface Warning {
  level: 'error' | 'warn';
  text: [string, string];
}

export function validate(dex: TbDex, team: Team): Warning[] {
  const out: Warning[] = [];
  const competitive = team.mode === 'competitive';
  const species = new Map<string, number>();
  const items = new Map<string, number>();
  let megas = 0;
  for (const member of team.members) {
    const pokemon = dex.byId.get(member.species);
    if (!pokemon) continue;
    const base = pokemon.base ?? pokemon.id;
    species.set(base, (species.get(base) ?? 0) + 1);
    if (member.item) items.set(member.item, (items.get(member.item) ?? 0) + 1);
    if (dex.megaFor(member.species, member.item)) megas++;
    const name = pokemon.name;
    if (member.moves.length === 0)
      out.push({ level: 'warn', text: [`${name} está sem golpes.`, `${name} has no moves.`] });
    else if (member.moves.length < 4)
      out.push({
        level: 'warn',
        text: [
          `${name} tem só ${member.moves.length} de 4 golpes.`,
          `${name} has ${member.moves.length} of 4 moves.`,
        ],
      });
    if (competitive && member.sp.reduce((a, b) => a + b, 0) < dex.rules.statPoints)
      out.push({
        level: 'warn',
        text: [`${name} ainda tem Stat Points livres.`, `${name} has unspent Stat Points.`],
      });
  }
  if (!competitive) return out;
  for (const [id, n] of species)
    if (n > 1)
      out.push({
        level: 'error',
        text: [
          `Pokémon repetido: ${dex.byId.get(id)?.name ?? id} (Species Clause).`,
          `Duplicate Pokémon: ${dex.byId.get(id)?.name ?? id} (Species Clause).`,
        ],
      });
  for (const [id, n] of items)
    if (n > 1)
      out.push({
        level: 'error',
        text: [
          `Item repetido: ${dex.items[id]?.name ?? id} (Item Clause).`,
          `Duplicate item: ${dex.items[id]?.name ?? id} (Item Clause).`,
        ],
      });
  if (megas > 1)
    out.push({
      level: 'warn',
      text: [
        `${megas} Megas no time: só uma pode Mega Evoluir por batalha.`,
        `${megas} Megas on the team: only one can Mega Evolve per battle.`,
      ],
    });
  return out;
}

export interface SpeedEntry {
  index: number;
  name: string;
  speed: number;
}

export function speedTiers(dex: TbDex, team: Team): SpeedEntry[] {
  return team.members
    .map((member, index) => {
      const form = battleForm(dex, member);
      if (!form) return null;
      // Casual teams have no fixed level or training: compare base Speed.
      const speed =
        team.mode === 'casual' ? form.stats[5] : calcStats(form.stats, member.sp, member.nature)[5];
      return { index, name: form.name, speed };
    })
    .filter((entry): entry is SpeedEntry => !!entry)
    .sort((a, b) => b.speed - a.speed);
}

export interface Suggestion {
  pokemon: TbPokemon;
  score: number;
  reasons: [string, string][];
}

/**
 * Partners for the current team, scored on what each one changes:
 * - defense: resisting the types the team is weak to (weighted by how exposed it is) and not
 *   piling up on the same weaknesses;
 * - offense: same-type attacks that hit what the team can't hit yet;
 * - balance: a new type rather than a repeated one, the attacking side (physical/special) and
 *   Speed the team lacks, and the doubles roles it misses;
 * - the ladder (competitive): frequent teammates and usage. Casual leans on base stats instead.
 */
/** Enough to put legendaries after the ordinary Pokémon that fit about as well. */
const LEGENDARY_PENALTY = 1.5;

export function suggestPartners(
  dex: TbDex,
  team: Team,
  usage: TbUsage | null | undefined,
  limit = 9,
): Suggestion[] {
  if (!team.members.length) return [];
  const forms = team.members.map((m) => battleForm(dex, m)).filter((f): f is TbPokemon => !!f);
  const taken = new Set(
    team.members.map((m) => {
      const p = dex.byId.get(m.species);
      return p?.base ?? p?.id;
    }),
  );
  const pt = (type: string) => TYPE_TRANSLATIONS[type.toLowerCase()] ?? type;

  // How exposed the team is to each attacking type: weak members minus resisting ones.
  const exposure = new Map(
    defensiveChart(dex, team).map((row) => [
      row.type,
      row.values.reduce((sum, v) => sum + (v > 1 ? (v >= 4 ? 1.5 : 1) : v < 1 ? -1 : 0), 0),
    ]),
  );
  // Types the team can't hit super effectively: with its attacks, or its own types if no
  // attacks were chosen yet.
  const coverage = offensiveCoverage(dex, team);
  const attacking = coverage.some((row) => row.by.length)
    ? new Set(coverage.flatMap((row) => row.by))
    : new Set(forms.flatMap((f) => f.types));
  const openTypes = dex.types.filter(
    (defense) => ![...attacking].some((attack) => effectiveness(dex, attack, [defense]) > 1),
  );
  const teamTypes = new Set(forms.flatMap((f) => f.types));
  const physical = forms.filter((f) => f.stats[1] >= f.stats[3]).length;
  const special = forms.length - physical;
  const hasFast = forms.some((f) => f.stats[5] >= 100);
  const missing = teamRoles(dex, team).filter(
    (role) =>
      !role.members.length && ['fakeout', 'speed', 'intimidate', 'redirect'].includes(role.id),
  );
  const candidates = usage
    ? Object.keys(usage.pokemon)
        .map((id) => dex.byId.get(id))
        .filter((p): p is TbPokemon => !!p)
    : dex.pickable;
  // Usage is recorded per battling form, so a Mega holding its stone has its own entry.
  const usageOf = team.members.map((m) => usage?.pokemon[battleForm(dex, m)?.id ?? m.species]);

  const results: Suggestion[] = [];
  for (const pokemon of candidates) {
    // Only fully evolved Pokémon: a suggestion should be a finished team member.
    if (pokemon.nfe || taken.has(pokemon.base ?? pokemon.id)) continue;
    const total = pokemon.stats.reduce((a, b) => a + b, 0);
    // Box legendaries (660+) would win every casual suggestion; leave them to the search.
    if (team.mode === 'casual' && total >= 660) continue;
    const reasons: [string, string][] = [];
    let score = 0;
    const stats = usage?.pokemon[pokemon.id];

    // Defense: the best of its abilities against each attacking type.
    const takes = (type: string) =>
      Math.min(...pokemon.abilities.map((a) => defensiveMultiplier(dex, type, pokemon, a)));
    const covers: string[] = [];
    const stacks: string[] = [];
    for (const [type, exposed] of exposure) {
      const m = pokemon.abilities.length ? takes(type) : effectiveness(dex, type, pokemon.types);
      if (exposed > 0 && m < 1) {
        covers.push(type);
        score += (m === 0 ? 0.8 : 0.6) * Math.min(exposed, 3);
      }
      if (m > 1 && exposed > 0) {
        stacks.push(type);
        score -= 0.5 * Math.min(exposed, 3) * (m >= 4 ? 1.5 : 1);
      }
    }
    if (covers.length)
      reasons.push([`Resiste a ${covers.map(pt).join(', ')}`, `Resists ${covers.join(', ')}`]);

    // Offense: its own types hitting what the team can't.
    const hits = openTypes.filter((defense) =>
      pokemon.types.some((own) => effectiveness(dex, own, [defense]) > 1),
    );
    if (hits.length) {
      score += hits.length * 0.35;
      reasons.push([
        `Seus golpes do mesmo tipo acertam ${hits.map(pt).join(', ')}`,
        `Its same-type moves hit ${hits.join(', ')}`,
      ]);
    }

    // Balance: new types, the attacking side and Speed the team lacks.
    const repeated = pokemon.types.filter((t) => teamTypes.has(t)).length;
    score -= repeated * 0.4;
    const isPhysical = pokemon.stats[1] >= pokemon.stats[3];
    const attack = Math.max(pokemon.stats[1], pokemon.stats[3]);
    if (attack >= 100 && forms.length >= 2) {
      if (!isPhysical && physical >= special + 2) {
        score += 0.5;
        reasons.push(['Ataque especial para equilibrar', 'Special attacker for balance']);
      } else if (isPhysical && special >= physical + 2) {
        score += 0.5;
        reasons.push(['Ataque físico para equilibrar', 'Physical attacker for balance']);
      }
    }
    if (!hasFast && pokemon.stats[5] >= 100) {
      score += 0.4;
      reasons.push(['Rápido, o time não tem', 'Fast, the team lacks Speed']);
    }

    // Ladder: frequent teammates (competitive).
    let partner = 0;
    for (const entry of usageOf) {
      const share = entry?.teammates.find(([id]) => id === pokemon.id)?.[1];
      if (share && share > partner) partner = share;
    }
    if (partner >= 0.1) {
      score += partner * 3;
      reasons.unshift([
        `Parceiro comum no ladder (${Math.round(partner * 100)}%)`,
        `Common ladder partner (${Math.round(partner * 100)}%)`,
      ]);
    }

    const roleNames = missing.filter((role) => {
      if (team.mode === 'casual') return false;
      const popular = new Set(stats?.moves.filter(([, s]) => s >= 0.3).map(([id]) => id));
      const fake = {
        species: pokemon.id,
        item: '',
        ability: stats?.abilities[0]?.[0] ?? pokemon.abilities[0],
        nature: 'serious',
        moves: [...popular],
        sp: [0, 0, 0, 0, 0, 0] as TeamMember['sp'],
      };
      return teamRoles(dex, { ...team, members: [fake] }).some(
        (r) => r.id === role.id && r.members.length,
      );
    });
    if (roleNames.length) {
      score += roleNames.length * 0.5;
      reasons.push([
        `Traz ${roleNames.map((r) => r.label[0]).join(', ')}`,
        `Brings ${roleNames.map((r) => r.label[1]).join(', ')}`,
      ]);
    }

    if (stats) score += Math.min(stats.usage, 0.5);
    // Without ladder data, prefer sturdier Pokémon among those that fit the same way.
    if (team.mode === 'casual') score += (Math.min(total, 600) / 600) * 0.8;
    // Legendaries are scarce in a playthrough (often one of each) and rarely on real teams:
    // suggest them after the others. Champions already ranks by ladder usage.
    if (team.mode === 'casual' && pokemon.legendary) score -= LEGENDARY_PENALTY;
    if (stacks.length >= 2) score -= 0.5;
    if (reasons.length && score > 0) results.push({ pokemon, score, reasons: reasons.slice(0, 3) });
  }
  // One suggestion per species: keep the best of the base form and its Megas.
  const seen = new Set<string>();
  return results
    .sort((a, b) => b.score - a.score)
    .filter(({ pokemon }) => {
      const key = pokemon.base ?? pokemon.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

export interface Threat {
  pokemon: TbPokemon;
  usage: number;
  /** Team members hit super effectively by at least one of its usual attacking types. */
  hits: number[];
}

/** Popular Pokémon whose common attacks hit several members super effectively. */
export function commonThreats(
  dex: TbDex,
  team: Team,
  usage: TbUsage | null | undefined,
  limit = 6,
): Threat[] {
  if (!usage || !team.members.length) return [];
  const forms = team.members.map((m) => [battleForm(dex, m), m.ability] as const);
  const threats: Threat[] = [];
  for (const [id, entry] of Object.entries(usage.pokemon).slice(0, 40)) {
    const pokemon = dex.byId.get(id);
    if (!pokemon) continue;
    const attackTypes = new Set(
      entry.moves
        .filter(([, share]) => share >= 0.25)
        .map(([move]) => dex.moves[move])
        .filter((mv) => mv && mv.category !== 'Status')
        .map((mv) => mv.type),
    );
    const hits = forms.flatMap(([form, ability], i) =>
      form && [...attackTypes].some((t) => defensiveMultiplier(dex, t, form, ability) > 1)
        ? [i]
        : [],
    );
    if (hits.length >= Math.min(2, team.members.length))
      threats.push({ pokemon, usage: entry.usage, hits });
  }
  return threats.sort((a, b) => b.hits.length - a.hits.length || b.usage - a.usage).slice(0, limit);
}
