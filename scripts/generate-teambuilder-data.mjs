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

/** "Charizard" + "Mega-Y" → "Mega Charizard Y"; "Meowstic" + "F-Mega" → "Mega Meowstic F". */
function formeName(base, forme) {
  const words = forme.split('-');
  const prefix = words.find((w) => w === 'Mega' || w === 'Primal');
  if (!prefix) return `${base} ${words.join(' ')}`;
  const rest = words.filter((w) => w !== prefix);
  const letter = rest.length && /^[XYZ]$/.test(rest.at(-1)) ? rest.pop() : '';
  return [prefix, base, ...rest, letter].filter(Boolean).join(' ');
}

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
      // "Raichu Alola" like the Pokédex, keeping hyphens that belong to the name (Ho-Oh); Megas
      // and Primals always lead with the prefix: "Mega Charizard Y", "Mega Meowstic F".
      name: s.forme ? formeName(s.baseSpecies, s.forme) : s.name,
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
let gamesData;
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
    versionNames,
    apiPokemon,
    apiSpecies,
    apiColors,
    speciesNames,
    apiEvolutions,
    apiForms,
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
      'version_names',
      'pokemon',
      'pokemon_species',
      'pokemon_colors',
      'pokemon_species_names',
      'pokemon_evolution',
      'pokemon_forms',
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
  // Version exclusives: what one version of a pair finds in the wild (and evolves from it)
  // that the other never does. PokeAPI has no encounters for Brilliant Diamond/Shining Pearl
  // and Scarlet/Violet, so those two come from the games' published lists.
  const pokemonRow = new Map(apiPokemon.map((p) => [p.identifier, p]));
  const pokemonById = new Map(apiPokemon.map((p) => [p.id, p]));
  const speciesName = new Map(apiSpecies.map((s) => [Number(s.id), s.identifier]));
  const catalogIds = new Map(
    catalog.entries
      .filter((e) => e.category === 'base' || e.category === 'regional')
      .map((e) => [e.name, e]),
  );
  const catalogBase = new Map(
    catalog.entries.filter((e) => e.category === 'base').map((e) => [e.baseId ?? e.id, e]),
  );
  /** The Team Builder ID of a PokeAPI Pokémon: its own form, or its species' default one. */
  const builderId = (identifier) => {
    const entry =
      catalogIds.get(identifier) ?? catalogBase.get(Number(pokemonRow.get(identifier)?.species_id));
    return entry && toID(entry.name);
  };
  const REGIONAL = /-(alola|galar|hisui|paldea)(-|$)/;
  /** Its evolutions, in the same regional form when they have one (Galarian Darumaka). */
  const evolvesInto = (identifier) => {
    const row = pokemonRow.get(identifier);
    if (!row) return [];
    const suffix = REGIONAL.exec(identifier)?.[1];
    return (children.get(Number(row.species_id)) ?? []).map((child) => {
      const name = speciesName.get(child);
      if (suffix) {
        const form = apiPokemon.find(
          (p) =>
            p.identifier === `${name}-${suffix}` || p.identifier.startsWith(`${name}-${suffix}-`),
        );
        if (form) return form.identifier;
      }
      return pokemonById.get(String(child))?.identifier ?? name;
    });
  };
  const versionLabel = new Map(
    versionNames
      .filter((n) => n.local_language_id === ENGLISH)
      // "Sword: The Isle of Armor" → "Sword".
      .map((n) => [n.version_id, n.name.split(':')[0]]),
  );
  // The CSV reader splits on every comma, which cuts "Let’s Go, Pikachu!".
  const LABELS = { 'lets-go-pikachu': 'Let’s Go Pikachu', 'lets-go-eevee': 'Let’s Go Eevee' };
  const seen = new Map();
  for (const row of encounters) {
    const id = pokemonById.get(row.pokemon_id)?.identifier;
    if (!id) continue;
    if (!seen.has(row.version_id)) seen.set(row.version_id, new Set());
    seen.get(row.version_id).add(id);
  }
  const exclusives = {};
  for (const group of versionGroups) {
    const pair = versions.filter((v) => v.version_group_id === group.id && seen.has(v.id));
    if (pair.length !== 2) continue;
    const [a, b] = pair.map((v) => seen.get(v.id));
    // Evolutions from later generations (Annihilape) are not in this game.
    const fitsGroup = (id) =>
      (speciesGeneration.get(Number(pokemonRow.get(id)?.species_id)) ?? 99) <=
      Number(group.generation_id);
    const speciesIn = (set) =>
      new Set([...set].map((id) => pokemonRow.get(id)?.species_id).filter(Boolean));
    const only = (mine, other) => {
      const otherSpecies = speciesIn(other);
      // A form difference counts only when it is a regional form (not Indeedee's gender).
      const missing = (id) =>
        !other.has(id) && (REGIONAL.test(id) || !otherSpecies.has(pokemonRow.get(id)?.species_id));
      const found = [...mine].filter(missing);
      // What they evolve into is exclusive too (Gloom in Red: Vileplume as well).
      for (let i = 0; i < found.length; i++)
        for (const next of evolvesInto(found[i]))
          if (!found.includes(next) && missing(next) && fitsGroup(next)) found.push(next);
      return [...new Set(found.map(builderId).filter(Boolean))].sort();
    };
    const label = (v) => LABELS[v.identifier] ?? versionLabel.get(v.id);
    exclusives[group.identifier] = {
      [label(pair[0])]: only(a, b),
      [label(pair[1])]: only(b, a),
    };
  }
  const listed = (names) =>
    names
      .map((n) => builderId(n))
      .filter(Boolean)
      .sort();
  exclusives['brilliant-diamond-shining-pearl'] = {
    'Brilliant Diamond': listed([
      'cranidos',
      'rampardos',
      'murkrow',
      'honchkrow',
      'stunky',
      'skuntank',
      'dialga',
      'seel',
      'dewgong',
      'scyther',
      'scizor',
      'larvitar',
      'pupitar',
      'tyranitar',
      'poochyena',
      'mightyena',
      'aron',
      'lairon',
      'aggron',
      'kecleon',
      'raikou',
      'entei',
      'suicune',
      'ho-oh',
    ]),
    'Shining Pearl': listed([
      'shieldon',
      'bastiodon',
      'misdreavus',
      'mismagius',
      'glameow',
      'purugly',
      'palkia',
      'slowpoke',
      'slowbro',
      'slowking',
      'pinsir',
      'houndour',
      'houndoom',
      'stantler',
      'spheal',
      'sealeo',
      'walrein',
      'bagon',
      'shelgon',
      'salamence',
      'articuno',
      'zapdos',
      'moltres',
      'lugia',
    ]),
  };
  exclusives['scarlet-violet'] = {
    Scarlet: listed([
      'tauros-paldea-blaze-breed',
      'armarouge',
      'great-tusk',
      'scream-tail',
      'brute-bonnet',
      'flutter-mane',
      'slither-wing',
      'sandy-shocks',
      'roaring-moon',
      'koraidon',
      'larvitar',
      'pupitar',
      'tyranitar',
      'drifloon',
      'drifblim',
      'stunky',
      'skuntank',
      'deino',
      'zweilous',
      'hydreigon',
      'skrelp',
      'dragalge',
      'oranguru',
      'stonjourner',
    ]),
    Violet: listed([
      'tauros-paldea-aqua-breed',
      'ceruledge',
      'iron-treads',
      'iron-bundle',
      'iron-hands',
      'iron-jugulis',
      'iron-moth',
      'iron-thorns',
      'iron-valiant',
      'miraidon',
      'misdreavus',
      'mismagius',
      'gulpin',
      'swalot',
      'bagon',
      'shelgon',
      'salamence',
      'clauncher',
      'clawitzer',
      'passimian',
      'eiscue-ice',
      'dreepy',
      'drakloak',
      'dragapult',
    ]),
  };

  // Battle mechanics of some games, from Showdown: Z-Crystals and their Z-Moves (Sun/Moon),
  // Max Moves and each Gigantamax form's G-Max Move (Sword/Shield).
  const zMoves = {};
  for (const [id, item] of Object.entries(data.items)) {
    if (!item.zMove) continue;
    if (item.zMoveType) {
      const move = Object.values(data.moves).find((m) => m.isZ === id);
      if (move) zMoves[id] = { type: item.zMoveType, move: move.name };
    } else if (item.zMoveFrom) {
      zMoves[id] = {
        move: item.zMove,
        from: toID(item.zMoveFrom),
        users: (item.itemUser ?? []).map(toID),
      };
    }
  }
  const maxMoves = {};
  for (const move of Object.values(data.moves))
    if (move.isMax === true)
      maxMoves[move.category === 'Status' ? 'Status' : move.type] = move.name;
  const gmax = {};
  for (const entry of catalog.entries) {
    if (entry.category !== 'gmax') continue;
    const base = entry.name.replace(/-gmax$/, '');
    const showdown =
      data.pokedex[toID(base)] ?? data.pokedex[toID(base.replace(/-(single-strike|amped)$/, ''))];
    const name = showdown?.canGigantamax;
    const move = name && data.moves[toID(name)];
    if (move) gmax[toID(base)] = { move: name, type: move.type, dexId: entry.id };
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
    exclusives,
    zMoves,
    maxMoves,
    gmax,
    // What each ability does (Showdown's short English text; PokeAPI has no Portuguese).
    abilities: Object.fromEntries(
      [...new Set(catalog.entries.flatMap((e) => e.abilities.map((a) => toID(a.name))))]
        .sort()
        .filter((id) => data.abilityText[id]?.shortDesc)
        .map((id) => [id, data.abilityText[id].shortDesc]),
    ),
  };

  // ---------- Daily games (Sudomon, Quem é esse Pokémon?) ----------
  // One entry per species and regional form, with what the puzzles ask about and a "fame"
  // score: how well known the Pokémon is, from how many games it appeared in, its
  // generation, its role (starter, legendary, pseudo-legendary, icon) and ladder usage.
  const speciesRow = new Map(apiSpecies.map((s) => [Number(s.id), s]));
  const colorName = new Map(apiColors.map((c) => [c.id, c.identifier]));
  const usagePath = fileURLToPath(
    new URL('../public/data/teambuilder/champions-vgc-usage.json', import.meta.url),
  );
  const ladder = existsSync(usagePath) ? JSON.parse(await readFile(usagePath, 'utf8')).pokemon : {};
  const STARTERS = [1, 152, 252, 387, 495, 650, 722, 810, 906].flatMap((n) => [
    n,
    n + 1,
    n + 2,
    n + 3,
    n + 4,
    n + 5,
    n + 6,
    n + 7,
    n + 8,
  ]);
  const PSEUDO = [147, 246, 371, 374, 443, 610, 633, 704, 782, 885, 996].flatMap((n) => [
    n,
    n + 1,
    n + 2,
  ]);
  const FOSSILS = [
    138, 139, 140, 141, 142, 345, 346, 347, 348, 408, 409, 410, 411, 564, 565, 566, 567, 696, 697,
    698, 699, 880, 881, 882, 883,
  ];
  // Well known beyond the games (anime, merchandise, memes).
  const ICONS = [
    1, 3, 4, 6, 7, 9, 25, 26, 37, 38, 39, 52, 54, 59, 65, 68, 79, 92, 93, 94, 95, 104, 123, 129,
    130, 131, 132, 133, 134, 135, 136, 143, 149, 150, 151, 175, 196, 197, 202, 248, 249, 250, 257,
    282, 384, 392, 393, 445, 448, 470, 471, 658, 700, 778,
  ];
  // Widely known beyond the icons: anime, mascots, popularity polls (kept short on purpose).
  const KNOWN = [
    2, 5, 8, 12, 16, 18, 19, 24, 27, 35, 36, 41, 42, 50, 51, 55, 58, 63, 64, 66, 74, 76, 77, 78, 81,
    90, 91, 96, 98, 100, 103, 106, 107, 108, 113, 115, 116, 118, 120, 121, 122, 124, 125, 126, 127,
    128, 137, 138, 140, 142, 144, 145, 146, 147, 148, 152, 155, 158, 172, 173, 174, 179, 181, 183,
    185, 194, 198, 199, 200, 201, 208, 212, 214, 215, 227, 228, 229, 230, 243, 244, 245, 246, 247,
    251, 252, 255, 258, 280, 281, 302, 303, 306, 310, 330, 334, 350, 354, 359, 371, 373, 376, 380,
    381, 382, 383, 385, 387, 390, 403, 405, 406, 407, 425, 428, 439, 442, 443, 444, 447, 461, 466,
    467, 468, 472, 473, 474, 475, 477, 478, 483, 484, 487, 491, 493, 495, 498, 501, 570, 571, 609,
    612, 635, 643, 644, 646, 650, 653, 656, 666, 681, 701, 702, 706, 712, 716, 717, 718, 722, 725,
    728, 745, 773, 785, 789, 790, 791, 792, 800, 810, 813, 816, 823, 887, 888, 889, 890, 906, 909,
    912, 1007, 1008,
    // Checked against fan popularity rankings (Dec 2026): fan favorites that ranked too low.
    195, 395, 492, 637, 648, 649, 704, 715,
  ];
  const REGION_BY_GEN = [
    '',
    'kanto',
    'johto',
    'hoenn',
    'sinnoh',
    'unova',
    'kalos',
    'alola',
    'galar',
    'paldea',
  ];
  const HISUI_SPECIES = new Set([899, 900, 901, 902, 903, 904, 905]);
  const GEN_FAME = [0, 1, 0.55, 0.4, 0.35, 0.25, 0.25, 0.25, 0.2, 0.2];
  const appearances = (entry) =>
    new Set(
      entry.moveGames
        .flatMap((index) => catalog.gameSets[index])
        .filter(
          (g) => !['red-green-japan', 'blue-japan', 'colosseum', 'xd', 'champions'].includes(g),
        ),
    ).size;
  const maxAppearances = Math.max(...catalog.entries.map(appearances));
  // How each species and regional form evolves, from PokeAPI's evolution table. The Legends
  // games swap trades for items (Linking Cord), so they are left out.
  const LEGENDS = new Set(
    versionGroups.filter((g) => g.identifier.startsWith('legends')).map((g) => g.id),
  );
  const STONES = new Set(
    ['fire', 'water', 'thunder', 'leaf', 'moon', 'sun', 'shiny', 'dusk', 'dawn', 'ice'].map(
      (s) => `${s}-stone`,
    ),
  );
  const itemIdentifier = new Map(apiItems.map((i) => [i.id, i.identifier]));
  const pokemonName = new Map(apiPokemon.map((p) => [Number(p.id), p.identifier]));
  const formPokemon = new Map(apiForms.map((f) => [f.id, Number(f.pokemon_id)]));
  const methodOf = (row) => {
    if (row.evolution_trigger_id === '2') return 'trade';
    if (row.evolution_trigger_id === '3')
      return STONES.has(itemIdentifier.get(row.trigger_item_id)) ? 'stone' : 'item';
    if (row.evolution_trigger_id === '1') {
      if (row.minimum_happiness) return 'friendship';
      if (row.held_item_id) return 'item';
      return 'level';
    }
    return 'other';
  };
  // Pokémon id → how it is reached (outside the Legends games); species id → the species it evolves from only as a
  // regional form (Sirfetch'd from Galarian Farfetch'd), so the base form does not evolve.
  const evolvedBy = new Map();
  const regionalParent = new Map();
  const evolutionRows = apiEvolutions.filter((row) => !LEGENDS.has(row.version_group_id));
  // Evolutions that only exist in a Legends game (Wyrdeer, Kleavor, Ursaluna) keep them.
  const reached = new Set(evolutionRows.map((row) => row.evolved_species_id));
  for (const row of apiEvolutions) {
    if (LEGENDS.has(row.version_group_id) && reached.has(row.evolved_species_id)) continue;
    const species = Number(row.evolved_species_id);
    const target = formPokemon.get(row.evolved_pokemon_form_id) ?? species;
    if (!evolvedBy.has(target)) evolvedBy.set(target, new Set());
    evolvedBy.get(target).add(methodOf(row));
  }
  for (const species of new Set(apiEvolutions.map((row) => Number(row.evolved_species_id)))) {
    const rows = apiEvolutions.filter((row) => Number(row.evolved_species_id) === species);
    const required = rows.map((row) => formPokemon.get(row.required_pokemon_form_id));
    if (required.every((id) => id && id >= 10000)) regionalParent.set(species, required[0]);
  }
  // Children of a Pokémon (base or regional form): regional-only evolutions belong to the form.
  const childrenOf = (entry) => {
    const species = entry.baseId ?? entry.id;
    const kids = (children.get(species) ?? []).filter((c) => speciesGeneration.has(c));
    if (entry.category === 'regional')
      return kids.filter((c) => {
        if (regionalParent.has(c)) return regionalParent.get(c) === entry.id;
        // A shared evolution counts when the form evolves into the same region's form or the
        // evolution has no regional form of its own (Galarian Slowpoke → Galarian Slowbro).
        const rows = apiEvolutions.filter((row) => Number(row.evolved_species_id) === c);
        const region = /-(alola|galar|hisui|paldea)(-|$)/.exec(entry.name)?.[1];
        return rows.some(
          (row) =>
            formPokemon.get(row.required_pokemon_form_id) === entry.id ||
            pokemonName.get(formPokemon.get(row.evolved_pokemon_form_id))?.includes(`-${region}`),
        );
      });
    return kids.filter((c) => !regionalParent.has(c));
  };
  // A family branches when some member evolves into two or more species.
  const rootOf = (species) => {
    while (parent.has(species)) species = parent.get(species);
    return species;
  };
  const branchedRoots = new Set();
  for (const [from, kids] of children)
    if (kids.filter((c) => speciesGeneration.has(c) && !regionalParent.has(c)).length > 1)
      branchedRoots.add(rootOf(from));
  const stageOf = (species) => {
    let stage = 1;
    for (let id = species; parent.has(id); id = parent.get(id)) stage++;
    return stage;
  };
  const tagsOf = (entry) => {
    const ps =
      data.pokedex[toID(entry.name)] ??
      (entry.category === 'base' ? defaultForm.get(entry.id) : undefined);
    return ps?.tags ?? [];
  };
  const englishSpecies = new Map(
    speciesNames
      .filter((n) => n.local_language_id === ENGLISH)
      .map((n) => [Number(n.pokemon_species_id), n.name]),
  );
  const games = catalog.entries
    .filter((e) => e.category === 'base' || e.category === 'regional')
    .map((entry) => {
      const species = entry.baseId ?? entry.id;
      const row = speciesRow.get(species);
      const generation = Number(row?.generation_id ?? 0);
      const form = /-(alola|galar|hisui|paldea)(-|$)/.exec(entry.name)?.[1];
      const region = form ?? (HISUI_SPECIES.has(species) ? 'hisui' : REGION_BY_GEN[generation]);
      const tags = tagsOf(entry);
      const flags = [
        row?.is_legendary === '1' && 'legendary',
        row?.is_mythical === '1' && 'mythical',
        row?.is_baby === '1' && 'baby',
        STARTERS.includes(species) && 'starter',
        PSEUDO.includes(species) && 'pseudo',
        FOSSILS.includes(species) && 'fossil',
        tags.includes('Ultra Beast') && 'ultra-beast',
        tags.includes('Paradox') && 'paradox',
        form && 'regional-form',
      ].filter(Boolean);
      const s = entry.stats;
      const bst = s.hp + s.attack + s.defense + s.spAtk + s.spDef + s.speed;
      const stage = stageOf(species);
      const final = childrenOf(entry).length === 0;
      const methods =
        stage > 1 ? [...(evolvedBy.get(entry.id) ?? evolvedBy.get(species) ?? [])] : [];
      const usage = ladder[toID(entry.name)]?.usage ?? 0;
      let fame = 0.2 * (appearances(entry) / maxAppearances) + 0.3 * (GEN_FAME[generation] ?? 0.35);
      if (ICONS.includes(species)) fame += 0.35;
      else if (KNOWN.includes(species)) fame += 0.25;
      if (STARTERS.includes(species)) fame += final ? 0.2 : 0.12;
      if (flags.includes('legendary') || flags.includes('mythical')) fame += 0.12;
      if (flags.includes('pseudo')) fame += 0.1;
      fame += 0.15 * Math.min(usage / 0.1, 1);
      if (form) fame -= 0.15;
      if (!final && stage === 2) fame -= 0.05;
      return {
        id: entry.id,
        name: entry.name,
        // Species name as players know it ("Mr. Mime", "Mimikyu", "Farfetch’d").
        label: englishSpecies.get(species) ?? entry.name,
        types: entry.types,
        abilities: entry.abilities.filter((a) => !a.isHidden).map((a) => toID(a.name)),
        hidden: entry.abilities.find((a) => a.isHidden)
          ? toID(entry.abilities.find((a) => a.isHidden).name)
          : null,
        region,
        generation,
        stage,
        final,
        evolves: stage > 1 || !final,
        evolvedBy: methods.sort(),
        branched: branchedRoots.has(rootOf(species)),
        flags,
        mega: entry.hasMega,
        gmax: entry.hasGmax,
        height: entry.height,
        weight: entry.weight,
        bst,
        color: colorName.get(row?.color_id) ?? null,
        fame,
      };
    });
  // Fame as a percentile (0 = least known, 100 = most known), so scores spread evenly.
  const order = [...games].sort((a, b) => a.fame - b.fame);
  order.forEach((g, i) => (g.fame = Math.round((i / (order.length - 1)) * 100)));
  gamesData = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: `https://github.com/PokeAPI/pokeapi/tree/${pokeapiRevision}`,
    abilities: Object.fromEntries(
      [
        ...new Set(
          [...games, ...catalog.entries.filter((e) => e.category === 'mega')].flatMap((g) =>
            g.category ? g.abilities.map((a) => toID(a.name)) : [...g.abilities, g.hidden],
          ),
        ),
      ]
        .filter(Boolean)
        .sort()
        .map((id) => [id, data.abilities[id]?.name ?? id]),
    ),
    pokemon: games,
    // Mega Evolutions, Primal forms and Gigantamax: answers of their own in the grids (and the
    // Megas in Mestre Pokémon). Each keeps its base Pokémon's region, family and roles.
    forms: catalog.entries
      .filter(
        (e) => (e.category === 'mega' || e.category === 'gmax') && englishSpecies.has(e.baseId),
      )
      .map((e) => {
        const base = games.find((g) => g.id === e.baseId);
        const s = e.stats;
        const species = englishSpecies.get(e.baseId);
        const primal = e.name.endsWith('-primal');
        const gmax = e.category === 'gmax';
        // "charizard-mega-x" → "Mega Charizard X"; "tatsugiri-curly-mega" → "Mega Tatsugiri
        // (Curly)"; "urshifu-rapid-strike-gmax" → "Gigantamax Urshifu (Rapid Strike)".
        const [head, tail = ''] = e.name.split(gmax ? '-gmax' : primal ? '-primal' : '-mega');
        const formWords = head
          .slice(speciesRow.get(e.baseId).identifier.length)
          .split('-')
          .filter(Boolean)
          .map(capital)
          .join(' ');
        const suffix = tail.replace(/^-/, '').toUpperCase();
        const prefix = gmax ? 'Gigantamax' : primal ? 'Primal' : 'Mega';
        const label =
          `${prefix} ${species}${suffix ? ` ${suffix}` : ''}` +
          (formWords ? ` (${formWords})` : '');
        return {
          ...base,
          id: e.id,
          name: e.name,
          label,
          types: e.types,
          abilities: e.abilities.filter((a) => !a.isHidden).map((a) => toID(a.name)),
          hidden: null,
          mega: false,
          gmax: false,
          height: e.height,
          weight: e.weight,
          bst: s.hp + s.attack + s.defense + s.spAtk + s.spDef + s.speed,
          flags: [...base.flags, gmax ? 'gmax-form' : 'mega-form', ...(primal ? ['primal'] : [])],
          fame: Math.max(0, base.fame - (gmax ? 15 : primal ? 5 : 10)),
        };
      }),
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
{
  const games = fileURLToPath(new URL('../public/data/games/', import.meta.url));
  await mkdir(games, { recursive: true });
  const text = `${JSON.stringify(gamesData)}\n`;
  await writeFile(join(games, 'pokemon.json'), text);
  console.log(`games/pokemon.json: ${Buffer.byteLength(text)} bytes`);
}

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
