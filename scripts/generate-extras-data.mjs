// Builds the data of the Extras tools from the PokeAPI CSVs (same revision as catalog.json):
// - public/data/extras/nuzlocke.json: the places of each game with wild, gift or static
//   Pokémon and who can be met there.
// - public/data/extras/catch.json: what the capture formulas need about each species.
//
// Usage: node scripts/generate-extras-data.mjs [--pokeapi-dir <dir>]
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const argValue = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

const catalog = JSON.parse(
  await readFile(new URL('../public/data/catalog.json', import.meta.url), 'utf8'),
);
const pokeapiRevision = /tree\/([a-f0-9]{40})/.exec(catalog.source)?.[1];
if (!pokeapiRevision) throw new Error('catalog.json has no PokeAPI revision.');

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = header.split(',');
  // The columns read here have no quoted commas before them.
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

/** Games of the Nuzlocke Tracker that PokeAPI has encounters for. */
const ENCOUNTER_GAMES = [
  'red-blue',
  'yellow',
  'gold-silver',
  'crystal',
  'ruby-sapphire',
  'emerald',
  'firered-leafgreen',
  'diamond-pearl',
  'platinum',
  'heartgold-soulsilver',
  'black-white',
  'black-2-white-2',
  'x-y',
  'omega-ruby-alpha-sapphire',
  'sun-moon',
  'ultra-sun-ultra-moon',
  'lets-go-pikachu-lets-go-eevee',
  'sword-shield',
];

/*
 * PokeAPI has no encounters for these: the places come from the games' own maps, in story
 * order, and any Pokémon of the game can be logged there.
 */
const SCARLET_VIOLET = [
  'Cabo Poco',
  'Poco Path',
  'Inlet Grotto',
  'South Province (Area One)',
  'Los Platos',
  'Mesagoza',
  'South Province (Area Two)',
  'Cortondo',
  'South Province (Area Four)',
  'South Province (Area Three)',
  'Artazon',
  'South Province (Area Five)',
  'South Province (Area Six)',
  'Alfornada',
  'East Province (Area One)',
  'Levincia',
  'East Province (Area Two)',
  'East Province (Area Three)',
  'Tagtree Thicket',
  'West Province (Area One)',
  'Cascarrafa',
  'Asado Desert',
  'West Province (Area Two)',
  'West Province (Area Three)',
  'Porto Marinada',
  'Medali',
  'Zapapico',
  'Montenevera',
  'Glaseado Mountain',
  'Dalizapa Passage',
  'Casseroya Lake',
  'North Province (Area One)',
  'North Province (Area Two)',
  'North Province (Area Three)',
  'Socarrat Trail',
  'Alfornada Cavern',
  'Area Zero',
];

const ENGLISH = '9';

const pokeapi = await checkoutPokeApi();
let nuzlocke;
let catchData;
try {
  const table = async (name) =>
    parseCsv(await readFile(join(pokeapi.dir, 'data/v2/csv', `${name}.csv`), 'utf8'));
  const [
    versionGroups,
    versions,
    encounters,
    areas,
    locations,
    locationNames,
    species,
    pokemon,
    stats,
    types,
    pokemonTypes,
    evolutions,
    items,
  ] = await Promise.all(
    [
      'version_groups',
      'versions',
      'encounters',
      'location_areas',
      'locations',
      'location_names',
      'pokemon_species',
      'pokemon',
      'pokemon_stats',
      'types',
      'pokemon_types',
      'pokemon_evolution',
      'items',
    ].map(table),
  );

  // ---------- Nuzlocke: places of each game ----------
  const groupName = new Map(versionGroups.map((g) => [g.id, g.identifier]));
  const versionGroup = new Map(versions.map((v) => [v.id, groupName.get(v.version_group_id)]));
  const areaLocation = new Map(areas.map((a) => [a.id, a.location_id]));
  const locationId = new Map(locations.map((l) => [l.id, l.identifier]));
  const englishName = new Map(
    locationNames
      .filter((n) => n.local_language_id === ENGLISH)
      .map((n) => [n.location_id, n.name]),
  );
  // Pokémon as the Games data has them (species and regional forms); other forms (Rotom's
  // appliances, Gigantamax in Max Raids) count as their species.
  const gamesData = JSON.parse(
    await readFile(new URL('../public/data/games/pokemon.json', import.meta.url), 'utf8'),
  );
  const known = new Set(gamesData.pokemon.map((p) => p.id));
  const speciesOfPokemon = new Map(pokemon.map((p) => [Number(p.id), Number(p.species_id)]));
  const asKnown = (id) => (known.has(id) ? id : speciesOfPokemon.get(id));
  const byGame = new Map();
  for (const row of encounters) {
    const game = versionGroup.get(row.version_id);
    if (!ENCOUNTER_GAMES.includes(game)) continue;
    const location = areaLocation.get(row.location_area_id);
    if (!byGame.has(game)) byGame.set(game, new Map());
    const places = byGame.get(game);
    if (!places.has(location)) places.set(location, { pokemon: new Set() });
    const place = places.get(location);
    const id = asKnown(Number(row.pokemon_id));
    if (known.has(id)) place.pokemon.add(id);
  }
  // A few places have no English name in PokeAPI ("mirage-island").
  const titleCase = (identifier) =>
    identifier.replace(
      /(^|-)([a-z])/g,
      (_, dash, letter) => `${dash && ' '}${letter.toUpperCase()}`,
    );
  const placeName = (id) =>
    (englishName.get(id) ?? titleCase(locationId.get(id)))
      // Typographic apostrophes in some names and plain ones in others.
      .replace(/’/g, "'")
      .trim();
  // Not places of the journey: roaming legends, Pokémon Centers, battle facilities.
  const NOT_A_PLACE = /^roaming|pok[eé]mon? ?center|pokecenter|battle (tower|frontier)/i;
  const games = {};
  for (const game of ENCOUNTER_GAMES) {
    const places = [...(byGame.get(game) ?? new Map())]
      .filter(([, place]) => place.pokemon.size)
      .map(([id, place]) => ({ name: placeName(id), place }))
      .filter(({ name }) => !NOT_A_PLACE.test(name))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    // Two PokeAPI locations can share a name (Sun/Moon's Verdant Cavern): merge them.
    const merged = new Map();
    for (const { name, place } of places) {
      if (!merged.has(name)) merged.set(name, new Set());
      for (const id of place.pokemon) merged.get(name).add(id);
    }
    games[game] = [...merged].map(([name, ids]) => ({
      name,
      pokemon: [...ids].sort((a, b) => a - b),
    }));
  }
  // Brilliant Diamond/Shining Pearl remake Diamond/Pearl's map.
  games['brilliant-diamond-shining-pearl'] = games['diamond-pearl'].map(({ name }) => ({
    name,
    pokemon: [],
  }));
  games['scarlet-violet'] = SCARLET_VIOLET.map((name) => ({ name, pokemon: [] }));
  nuzlocke = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: `https://github.com/PokeAPI/pokeapi/tree/${pokeapiRevision}`,
    games,
  };

  // ---------- Catch rate calculator: species ----------
  const typeName = new Map(types.map((t) => [t.id, t.identifier]));
  const typesOf = new Map();
  for (const row of pokemonTypes) {
    if (!typesOf.has(row.pokemon_id)) typesOf.set(row.pokemon_id, []);
    typesOf.get(row.pokemon_id)[Number(row.slot) - 1] = typeName.get(row.type_id);
  }
  const statsOf = new Map();
  for (const s of stats) {
    if (!statsOf.has(s.pokemon_id)) statsOf.set(s.pokemon_id, {});
    statsOf.get(s.pokemon_id)[s.stat_id] = Number(s.base_stat);
  }
  const defaultForm = new Map(
    pokemon.filter((p) => p.is_default === '1').map((p) => [p.species_id, p]),
  );
  const moonStone = items.find((i) => i.identifier === 'moon-stone')?.id;
  const moonStoneUsers = new Set(
    evolutions
      .filter((e) => e.trigger_item_id === moonStone)
      .map((e) => species.find((s) => s.id === e.evolved_species_id)?.evolves_from_species_id)
      .filter(Boolean)
      .map(Number),
  );
  catchData = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: `https://github.com/PokeAPI/pokeapi/tree/${pokeapiRevision}`,
    // [id, identifier, generation, capture rate, gender rate (-1 genderless), base HP,
    //  base Speed, weight in hectograms, types]
    species: species
      .filter((s) => known.has(Number(s.id)) && defaultForm.has(s.id))
      .sort((a, b) => Number(a.id) - Number(b.id))
      .map((s) => {
        const form = defaultForm.get(s.id);
        const base = statsOf.get(form.id);
        return [
          Number(s.id),
          s.identifier,
          Number(s.generation_id),
          Number(s.capture_rate),
          Number(s.gender_rate),
          base[1],
          base[6],
          Number(form.weight),
          typesOf.get(form.id).filter(Boolean),
        ];
      }),
    moonStone: [...moonStoneUsers].sort((a, b) => a - b),
  };
} finally {
  await pokeapi.cleanup();
}

const directory = fileURLToPath(new URL('../public/data/extras/', import.meta.url));
await mkdir(directory, { recursive: true });
async function writeJson(name, value) {
  const text = `${JSON.stringify(value)}\n`;
  await writeFile(join(directory, `${name}.tmp`), text);
  await rename(join(directory, `${name}.tmp`), join(directory, name));
  console.log(`${name}: ${Buffer.byteLength(text)} bytes`);
}
await writeJson('nuzlocke.json', nuzlocke);
await writeJson('catch.json', catchData);
