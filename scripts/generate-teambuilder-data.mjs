// Builds the Team Builder data for Pokémon Champions by crossing three sources:
// - Pokémon Showdown (MIT): legality, learnsets, rebalanced moves, items, abilities, type chart.
// - The local PokeAPI catalog (public/data/catalog.json): AdibDex IDs for names and sprites.
// - Smogon usage stats (aggregated ladder numbers): usage, moves, items, teammates, spreads.
// Smogon analyses and written sets are copyrighted and are intentionally not used.
//
// Usage:
//   node scripts/generate-teambuilder-data.mjs [--ps-dir <dir>] [--pokeapi-dir <dir>]
//     [--usage YYYY-MM | --no-usage]
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PS_REVISION = process.env.PS_DATA_REVISION || '118e8f7f55c0e7723f3cf52872ec30d795948684';
const MOD = 'champions';
const FORMATS = [
  { id: 'vgc', label: 'VGC 2026 Reg M-C', gameType: 'doubles', usage: 'gen9championsvgc2026regmc' },
  { id: 'bss', label: 'BSS Reg M-C', gameType: 'singles', usage: 'gen9championsbssregmc' },
];
const STATS_BASE = process.env.SMOGON_STATS_URL || 'https://www.smogon.com/stats';
const USAGE_CUTOFF = 1630;
// Keep only what the UI will show; the raw files are several megabytes.
const USAGE_LIMITS = { moves: 10, items: 6, abilities: 3, teammates: 10, spreads: 5, counters: 8 };
const USAGE_MIN_SHARE = 0.01;

const args = process.argv.slice(2);
const argValue = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const toID = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
const round = (n, digits = 4) => Number(n.toFixed(digits));

// ---------- Pokémon Showdown ----------
async function checkoutShowdown() {
  const local = argValue('--ps-dir');
  if (local) return { dir: local, cleanup: async () => {} };
  if (!/^[a-f0-9]{40}$/.test(PS_REVISION)) throw new Error('Expected a full Showdown commit SHA.');
  const dir = await mkdtemp(join(tmpdir(), 'adibdex-ps-'));
  const git = (...gitArgs) => execFileSync('git', gitArgs, { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  git('remote', 'add', 'origin', 'https://github.com/smogon/pokemon-showdown');
  git(
    'sparse-checkout',
    'set',
    '--no-cone',
    '/data/*.ts',
    '/data/text/*.ts',
    `/data/mods/${MOD}/*.ts`,
  );
  git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', PS_REVISION);
  git('checkout', '-q', 'FETCH_HEAD');
  return { dir, cleanup: () => rm(dir, { recursive: true, force: true }) };
}

async function load(dir, file) {
  const path = join(dir, 'data', file);
  if (!existsSync(path)) return {};
  // Node strips the TypeScript annotations; the tables are plain object literals.
  const module = await import(pathToFileURL(path).href);
  return Object.values(module)[0];
}

// Mod tables override the base tables, entry by entry ("inherit: true").
function merge(base, mod) {
  const out = { ...base };
  for (const [id, entry] of Object.entries(mod)) {
    out[id] = entry.inherit ? { ...base[id], ...entry } : entry;
  }
  return out;
}

const { dir: psDir, cleanup } = await checkoutShowdown();
let data;
try {
  const [pokedex, moves, items, abilities, typechart, formatsData, learnsets] = await Promise.all([
    load(psDir, 'pokedex.ts'),
    load(psDir, 'moves.ts'),
    load(psDir, 'items.ts'),
    load(psDir, 'abilities.ts'),
    load(psDir, 'typechart.ts'),
    load(psDir, 'formats-data.ts'),
    load(psDir, 'learnsets.ts'),
  ]);
  const [modMoves, modItems, modAbilities, modFormats, modLearnsets, modPokedex] =
    await Promise.all(
      ['moves.ts', 'items.ts', 'abilities.ts', 'formats-data.ts', 'learnsets.ts', 'pokedex.ts'].map(
        (file) => load(psDir, `mods/${MOD}/${file}`),
      ),
    );
  data = {
    pokedex: merge(pokedex, modPokedex),
    moves: merge(moves, modMoves),
    items: merge(items, modItems),
    abilities: merge(abilities, modAbilities),
    typechart,
    formats: merge(formatsData, modFormats),
    learnsets: { ...learnsets, ...modLearnsets },
    abilityText: await load(psDir, 'text/abilities.ts'),
  };
} finally {
  await cleanup();
}

// ---------- Legality ----------
const species = [];
for (const [id, s] of Object.entries(data.pokedex)) {
  const f = data.formats[id];
  if (!f || f.isNonstandard || !f.tier || f.tier === 'Illegal') continue;
  species.push({ id, ...s, ...f });
}
// Flat Rules (both Reg M-C formats) ban Mythical and Restricted Legendary Pokémon.
const flatLegal = (s) =>
  !(s.tags || []).includes('Mythical') && !(s.tags || []).includes('Restricted Legendary');

function learnsetOf(s) {
  // Megas and cosmetic forms share the base learnset; Showdown stores it once.
  for (const key of [s.id, toID(s.changesFrom), toID(s.baseSpecies)]) {
    const learnset = key && data.learnsets[key]?.learnset;
    if (learnset) {
      return Object.entries(learnset)
        .filter(([, sources]) => sources.some((source) => source.startsWith('9')))
        .map(([move]) => move);
    }
  }
  return [];
}

// ---------- PokeAPI (AdibDex catalog) ----------
const catalog = JSON.parse(
  await readFile(fileURLToPath(new URL('../public/data/catalog.json', import.meta.url)), 'utf8'),
);
const byName = new Map(catalog.entries.map((e) => [toID(e.name), e]));
const byId = new Map(catalog.entries.map((e) => [e.id, e]));
// Showdown names that differ from PokeAPI identifiers (beyond removing hyphens).
const ALIASES = {
  taurospaldeacombat: 'taurospaldeacombatbreed',
  taurospaldeablaze: 'taurospaldeablazebreed',
  taurospaldeaaqua: 'taurospaldeaaquabreed',
  meowsticmmega: 'meowsticmalemega',
  meowsticfmega: 'meowsticfemalemega',
};
const unmatched = [];
function catalogEntry(s) {
  const exact = byName.get(ALIASES[s.id] ?? s.id);
  if (exact) return { entry: exact, exact: true };
  // Default forms are named in PokeAPI ("aegislash-shield") but not in Showdown ("aegislash").
  if (!s.forme || s.baseForme) return { entry: byId.get(s.num), exact: true };
  // A form missing from the catalog falls back to its species, so the sprite is still right-ish.
  unmatched.push(s.id);
  return { entry: byId.get(s.num), exact: false };
}

// PokeAPI also records the Champions learnsets: report disagreements instead of hiding them.
function compareLearnset(s, entry, moves) {
  const gameSets = catalog.gameSets;
  const api = new Set(
    entry.moves.filter((_, i) => gameSets[entry.moveGames[i]].includes(MOD)).map(toID),
  );
  if (!api.size) return null;
  const ps = new Set(moves);
  const missing = [...ps].filter((m) => !api.has(m)).length;
  const extra = [...api].filter((m) => !ps.has(m)).length;
  return missing || extra ? `${s.id} (+${missing}/-${extra})` : null;
}
const learnsetDiffs = [];

// ---------- Compact tables ----------
const TYPES = Object.keys(data.typechart)
  .filter((t) => t !== 'stellar')
  .map((t) => t[0].toUpperCase() + t.slice(1));
// chart[attack][defense]: multiplier ×1, ×2, ×0.5 or ×0.
const DAMAGE = { 0: 1, 1: 2, 2: 0.5, 3: 0 };
const chart = Object.fromEntries(
  TYPES.map((attack) => [
    attack,
    TYPES.map((defense) => DAMAGE[data.typechart[toID(defense)].damageTaken[attack] ?? 0]),
  ]),
);

const MOVE_FLAGS = ['contact', 'sound', 'punch', 'bite', 'slicing', 'pulse', 'bullet', 'wind'];
const usedMoves = new Set();
const usedAbilities = new Set();
const pokemon = species
  .sort((a, b) => a.num - b.num || a.id.localeCompare(b.id))
  .map((s) => {
    const { entry, exact } = catalogEntry(s);
    if (!entry) throw new Error(`No catalog entry for ${s.id} (#${s.num}).`);
    const moves = learnsetOf(s).filter((m) => data.moves[m] && !data.moves[m].isNonstandard);
    if (!moves.length) throw new Error(`Empty learnset for ${s.id}.`);
    if (exact && !s.forme?.startsWith('Mega')) {
      const diff = compareLearnset(s, entry, moves);
      if (diff) learnsetDiffs.push(diff);
    }
    moves.forEach((m) => usedMoves.add(m));
    const abilities = Object.values(s.abilities).map(toID);
    abilities.forEach((a) => usedAbilities.add(a));
    const b = s.baseStats;
    return {
      id: s.id,
      // "Charizard Mega Y" like the Pokédex, keeping hyphens that belong to the name (Ho-Oh).
      name: s.forme ? `${s.baseSpecies} ${s.forme.replace(/-/g, ' ')}` : s.name,
      dexId: entry.id,
      ...(exact ? {} : { approxSprite: true }),
      ...(s.baseSpecies && s.baseSpecies !== s.name ? { base: toID(s.baseSpecies) } : {}),
      ...(s.forme?.startsWith('Mega') ? { mega: true, stone: toID(s.requiredItem) } : {}),
      types: s.types,
      stats: [b.hp, b.atk, b.def, b.spa, b.spd, b.spe],
      abilities,
      moves: moves.sort(),
      tier: { singles: s.tier, doubles: s.doublesTier },
      ...(flatLegal(s) ? {} : { flatBanned: true }),
      ...(s.evos?.length ? { nfe: true } : {}),
      weight: s.weightkg,
    };
  });

const moves = Object.fromEntries(
  [...usedMoves].sort().map((id) => {
    const m = data.moves[id];
    const flags = MOVE_FLAGS.filter((flag) => m.flags?.[flag]);
    return [
      id,
      {
        name: m.name,
        type: m.type,
        category: m.category,
        power: m.basePower || 0,
        accuracy: m.accuracy === true ? 0 : m.accuracy,
        pp: Math.min(m.pp, 20),
        priority: m.priority || 0,
        target: m.target,
        ...(flags.length ? { flags } : {}),
        ...(m.stallingMove ? { protect: true } : {}),
        ...(m.multihit ? { multihit: m.multihit } : {}),
        ...(m.drain ? { drain: m.drain } : {}),
        ...(m.recoil ? { recoil: m.recoil } : {}),
        ...(m.selfSwitch ? { pivot: true } : {}),
        ...(m.weather ? { weather: m.weather } : {}),
        ...(m.terrain ? { terrain: m.terrain } : {}),
        ...(m.pseudoWeather ? { field: m.pseudoWeather } : {}),
        ...(m.sideCondition ? { side: m.sideCondition } : {}),
        ...(m.boosts ? { boosts: m.boosts } : {}),
        ...(m.heal || m.flags?.heal ? { heal: true } : {}),
        ...(m.self?.boosts ? { selfBoosts: m.self.boosts } : {}),
        ...(m.status ? { status: m.status } : {}),
        ...(m.secondary?.chance ? { secondary: m.secondary.chance } : {}),
      },
    ];
  }),
);

const abilities = Object.fromEntries(
  [...usedAbilities].sort().map((id) => [
    id,
    {
      name: data.abilities[id]?.name ?? id,
      ...(data.abilityText[id]?.shortDesc ? { desc: data.abilityText[id].shortDesc } : {}),
    },
  ]),
);

const items = Object.fromEntries(
  Object.entries(data.items)
    .filter(([, item]) => !item.isNonstandard)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, item]) => [
      id,
      {
        name: item.name,
        ...(item.megaStone ? { mega: Object.values(item.megaStone).map(toID) } : {}),
      },
    ]),
);

// ---------- Usage stats ----------
function previousMonth() {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return date.toISOString().slice(0, 7);
}

const sum = (record) => Object.values(record || {}).reduce((total, n) => total + n, 0);
// Shares are "% of this Pokémon's sets": every set has exactly one ability, so the ability
// weights add up to the number of sets. A set has four moves, so move shares add up to ~4.
function top(record, limit, total, normalize = toID) {
  if (!total) return [];
  return Object.entries(record)
    .map(([key, n]) => [normalize(key), n / total])
    .filter(([key, share]) => key && key !== 'nothing' && share >= USAGE_MIN_SHARE)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, share]) => [key, round(share, 3)]);
}

const legalIds = new Set(pokemon.map((p) => p.id));
async function fetchUsage(format, month) {
  const url = `${STATS_BASE}/${month}/chaos/${format.usage}-${USAGE_CUTOFF}.json`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(60_000),
    headers: { 'User-Agent': 'adibdex-data-updater' },
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const raw = await response.json();
  const entries = Object.entries(raw.data)
    .map(([name, d]) => ({ id: toID(name), d }))
    .filter(({ id }) => legalIds.has(id))
    .sort((a, b) => b.d.usage - a.d.usage);
  return {
    source: url,
    month,
    cutoff: USAGE_CUTOFF,
    battles: raw.info?.['number of battles'] ?? null,
    pokemon: Object.fromEntries(
      entries
        .filter(({ d }) => d.usage >= 0.005)
        .map(({ id, d }) => {
          const sets = sum(d.Abilities) || d['Raw count'] || 0;
          // "Checks and Counters" values are [matchups, KO-or-switch share, deviation].
          const counters = Object.entries(d['Checks and Counters'] || {})
            .filter(([name, v]) => legalIds.has(toID(name)) && v[0] >= 20)
            .sort((a, b) => b[1][1] - b[1][2] * 4 - (a[1][1] - a[1][2] * 4))
            .slice(0, USAGE_LIMITS.counters)
            .map(([name, v]) => [toID(name), round(v[1], 3)]);
          return [
            id,
            {
              usage: round(d.usage),
              moves: top(d.Moves, USAGE_LIMITS.moves, sets),
              items: top(d.Items, USAGE_LIMITS.items, sets),
              abilities: top(d.Abilities, USAGE_LIMITS.abilities, sets),
              teammates: top(d.Teammates, USAGE_LIMITS.teammates, sets),
              // Spread keys look like "Jolly:2/32/0/0/0/32" (nature: SP per stat).
              spreads: top(d.Spreads, USAGE_LIMITS.spreads, sets, (key) => key),
              ...(counters.length ? { counters } : {}),
            },
          ];
        }),
    ),
  };
}

// ---------- Casual mode (any game, PokeAPI only) ----------
// Pokémon, learnsets and games come from catalog.json at runtime; this adds what the catalog
// lacks: each move's type, power and category, and the held items with the generations
// where they exist. Same PokeAPI revision as the catalog.
const pokeapiRevision = /tree\/([a-f0-9]{40})/.exec(catalog.source)?.[1];
if (!pokeapiRevision) throw new Error('catalog.json has no PokeAPI revision.');

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = header.split(',');
  // These tables have no quoted fields with commas in the columns we read.
  return lines.map((line) => Object.fromEntries(line.split(',').map((v, i) => [keys[i], v])));
}

async function checkoutPokeApi() {
  const local = argValue('--pokeapi-dir');
  if (local) return { dir: local, cleanup: async () => {} };
  const dir = await mkdtemp(join(tmpdir(), 'adibdex-pokeapi-'));
  const git = (...gitArgs) => execFileSync('git', gitArgs, { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  git('remote', 'add', 'origin', 'https://github.com/PokeAPI/pokeapi');
  git('sparse-checkout', 'set', '--no-cone', '/data/v2/csv/*.csv');
  git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', pokeapiRevision);
  git('checkout', '-q', 'FETCH_HEAD');
  return { dir, cleanup: () => rm(dir, { recursive: true, force: true }) };
}

const HELD_CATEGORIES = new Set([5, 6, 7, 12, 13, 15, 17, 18, 19, 36, 42, 44, 45, 46]);
const TARGETS = {
  7: 'self',
  9: 'allAdjacent',
  11: 'allAdjacentFoes',
  13: 'allies',
  4: 'allySide',
  6: 'foeSide',
  12: 'all',
};
const CATEGORIES = { 1: 'Status', 2: 'Physical', 3: 'Special' };
const ENGLISH = '9';
const capital = (text) => text[0].toUpperCase() + text.slice(1);

const pokeapi = await checkoutPokeApi();
let casual;
try {
  const table = async (name) =>
    parseCsv(await readFile(join(pokeapi.dir, 'data/v2/csv', `${name}.csv`), 'utf8'));
  const [
    apiMoves,
    moveNames,
    apiTypes,
    apiItems,
    itemNames,
    itemGens,
    versionGroups,
    dexGroups,
    dexNumbers,
    encounters,
    versions,
    apiPokemon,
    apiSpecies,
  ] = await Promise.all(
    [
      'moves',
      'move_names',
      'types',
      'items',
      'item_names',
      'item_game_indices',
      'version_groups',
      'pokedex_version_groups',
      'pokemon_dex_numbers',
      'encounters',
      'versions',
      'pokemon',
      'pokemon_species',
    ].map(table),
  );
  const typeName = new Map(apiTypes.map((t) => [t.id, capital(t.identifier)]));
  const englishMove = new Map(
    moveNames.filter((n) => n.local_language_id === ENGLISH).map((n) => [n.move_id, n.name]),
  );
  const englishItem = new Map(
    itemNames.filter((n) => n.local_language_id === ENGLISH).map((n) => [n.item_id, n.name]),
  );
  const learnable = new Set(catalog.entries.flatMap((e) => e.moves.map(toID)));
  const casualMoves = {};
  for (const m of apiMoves) {
    const id = toID(m.identifier);
    if (!learnable.has(id) || !CATEGORIES[m.damage_class_id]) continue;
    casualMoves[id] = {
      name: englishMove.get(m.id) ?? m.identifier,
      type: typeName.get(m.type_id),
      category: CATEGORIES[m.damage_class_id],
      power: Number(m.power) || 0,
      accuracy: Number(m.accuracy) || 0,
      pp: Number(m.pp) || 0,
      priority: Number(m.priority) || 0,
      target: TARGETS[m.target_id] ?? 'normal',
    };
  }
  const gens = new Map();
  for (const row of itemGens) {
    if (!gens.has(row.item_id)) gens.set(row.item_id, new Set());
    gens.get(row.item_id).add(Number(row.generation_id));
  }
  const casualItems = {};
  for (const item of apiItems) {
    const held =
      HELD_CATEGORIES.has(Number(item.category_id)) ||
      (item.category_id === '3' && item.identifier.endsWith('-berry'));
    // Z-Crystals have a bag item and a held item ("firium-z--held") without game indices;
    // they only exist in Sun/Moon and Ultra Sun/Ultra Moon (generation 7).
    const zCrystal = item.category_id === '46';
    if (!held || (!gens.has(item.id) && !zCrystal)) continue;
    const id = toID(item.identifier.replace(/--held$/, ''));
    if (casualItems[id]) continue;
    casualItems[id] = {
      name: (englishItem.get(item.id) ?? item.identifier).replace(/ \(held\)$/i, ''),
      gens: zCrystal ? [7] : [...gens.get(item.id)].sort((a, b) => a - b),
      ...(item.category_id === '44' ? { mega: true } : {}),
      ...(zCrystal ? { z: true } : {}),
    };
  }
  // Not fully evolved, per form (Galarian Corsola evolves, the regular one does not).
  const defaultForm = new Map(
    Object.entries(data.pokedex)
      .filter(([, sp]) => !sp.forme && sp.num > 0)
      .map(([, sp]) => [sp.num, sp]),
  );
  const nfe = catalog.entries
    .filter((e) => e.category === 'base' || e.category === 'regional')
    .filter((e) => {
      const sp =
        data.pokedex[toID(e.name)] ?? (e.category === 'base' ? defaultForm.get(e.id) : undefined);
      return sp?.evos?.length;
    })
    .map((e) => e.id);
  // Species obtainable in each game without trading from another one: its regional
  // Pokédex(es), every wild/gift/static encounter (FireRed/LeafGreen's Sevii Islands, Johto
  // in post-game...), then what they evolve into and, from generation 2 on, what hatches from
  // them, limited to species that existed in that generation.
  const groupName = new Map(versionGroups.map((g) => [g.id, g.identifier]));
  const groupGeneration = new Map(
    versionGroups.map((g) => [g.identifier, Number(g.generation_id)]),
  );
  const versionGroup = new Map(versions.map((v) => [v.id, groupName.get(v.version_group_id)]));
  const speciesOf = new Map(apiPokemon.map((p) => [p.id, Number(p.species_id)]));
  const speciesGeneration = new Map(apiSpecies.map((s) => [Number(s.id), Number(s.generation_id)]));
  const parent = new Map(
    apiSpecies
      .filter((s) => s.evolves_from_species_id)
      .map((s) => [Number(s.id), Number(s.evolves_from_species_id)]),
  );
  const children = new Map();
  for (const [child, from] of parent) {
    if (!children.has(from)) children.set(from, []);
    children.get(from).push(child);
  }
  const found = new Map();
  const add = (game, species) => {
    if (!game || !species) return;
    if (!found.has(game)) found.set(game, new Set());
    found.get(game).add(species);
  };
  const dexSpecies = new Map();
  for (const row of dexNumbers) {
    if (!dexSpecies.has(row.pokedex_id)) dexSpecies.set(row.pokedex_id, []);
    dexSpecies.get(row.pokedex_id).push(Number(row.species_id));
  }
  for (const row of dexGroups)
    for (const species of dexSpecies.get(row.pokedex_id) ?? [])
      add(groupName.get(row.version_group_id), species);
  for (const row of encounters)
    add(versionGroup.get(row.version_id), speciesOf.get(row.pokemon_id));
  // Their Pokédex already lists everything: no breeding, no evolutions outside of it.
  const closedDex = new Set([
    'lets-go-pikachu-lets-go-eevee',
    'legends-arceus',
    'legends-za',
    'mega-dimension',
    'champions',
  ]);
  const available = {};
  for (const [game, species] of found) {
    const generation = closedDex.has(game) ? 0 : groupGeneration.get(game);
    const fits = (id) => (speciesGeneration.get(id) ?? 99) <= generation;
    const queue = [...species];
    while (queue.length) {
      const id = queue.pop();
      const next = [...(children.get(id) ?? [])];
      if (generation >= 2 && parent.has(id)) next.push(parent.get(id));
      for (const other of next)
        if (fits(other) && !species.has(other)) {
          species.add(other);
          queue.push(other);
        }
    }
    available[game] = [...species]
      .filter((id) => closedDex.has(game) || fits(id))
      .sort((a, b) => a - b);
  }
  casual = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: `https://github.com/PokeAPI/pokeapi/tree/${pokeapiRevision}`,
    games: Object.fromEntries(versionGroups.map((g) => [g.identifier, Number(g.generation_id)])),
    types: TYPES,
    chart,
    moves: casualMoves,
    items: casualItems,
    nfe,
    available,
    // Species → the species it evolves from, for moves learned before evolving.
    prevo: Object.fromEntries([...parent].sort((a, b) => a[0] - b[0])),
    // What each ability does (Showdown's short English text; PokeAPI has no Portuguese).
    abilities: Object.fromEntries(
      [...new Set(catalog.entries.flatMap((e) => e.abilities.map((a) => toID(a.name))))]
        .sort()
        .filter((id) => data.abilityText[id]?.shortDesc)
        .map((id) => [id, data.abilityText[id].shortDesc]),
    ),
  };
} finally {
  await pokeapi.cleanup();
}

// ---------- Write ----------
const directory = fileURLToPath(new URL('../public/data/teambuilder/', import.meta.url));
await mkdir(directory, { recursive: true });
async function writeJson(name, value) {
  const text = `${JSON.stringify(value)}\n`;
  await writeFile(join(directory, `${name}.tmp`), text);
  await rename(join(directory, `${name}.tmp`), join(directory, name));
  console.log(`${name}: ${Buffer.byteLength(text)} bytes`);
}

await writeJson(`${MOD}.json`, {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: `https://github.com/smogon/pokemon-showdown/tree/${PS_REVISION}`,
  catalogSource: catalog.source,
  formats: FORMATS.map(({ id, label, gameType }) => ({ id, label, gameType })),
  // Level 50, no IVs, Stat Points (66 total, 32 max per stat) instead of EVs.
  rules: { level: 50, statPoints: 66, maxStatPoints: 32, itemClause: true, oneMegaPerBattle: true },
  types: TYPES,
  chart,
  pokemon,
  moves,
  abilities,
  items,
});

await writeJson('casual.json', casual);

if (!args.includes('--no-usage')) {
  const month = argValue('--usage') || previousMonth();
  for (const format of FORMATS) {
    try {
      await writeJson(`${MOD}-${format.id}-usage.json`, await fetchUsage(format, month));
    } catch (error) {
      // Usage is optional: keep the previous file instead of failing the whole build.
      console.warn(`Usage for ${format.label} skipped: ${error.message}`);
    }
  }
}

console.log(
  `Team Builder: ${pokemon.length} Pokémon (${pokemon.filter((p) => p.mega).length} Megas), ` +
    `${Object.keys(moves).length} moves, ${Object.keys(items).length} items.`,
);
if (learnsetDiffs.length)
  console.warn(
    `Learnsets differing from PokeAPI (${learnsetDiffs.length}): ${learnsetDiffs.slice(0, 15).join(', ')}`,
  );
if (unmatched.length)
  console.warn(`Forms without their own catalog entry: ${unmatched.join(', ')}`);
