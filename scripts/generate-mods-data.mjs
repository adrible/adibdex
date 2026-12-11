// Builds what the Team Builder knows about the Minecraft Pokémon mods (public/data/teambuilder/
// mods.json), crossing them with the local PokeAPI catalog:
// - Cobblemon (MPL-2.0, open source on GitLab): which Pokémon and regional forms are in the mod,
//   the moves each learns there, and its held items. Its species files say "implemented".
// - Pixelmon is closed source. Its wiki lists all 1025 Pokémon as available ("Available
//   Pokémon"), with Mega Evolution, Z-Moves, Dynamax and Terastallization, so it needs no list.
// Only facts (which species, moves and item IDs exist) are used; no art, models or text.
//
// Usage: node scripts/generate-mods-data.mjs
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const COBBLEMON_TAG = process.env.COBBLEMON_TAG || '1.8.4';
const PIXELMON_VERSION = '9.4';
const SPECIES_PATH = 'common/src/main/resources/data/cobblemon/species';
const LANG_PATH = 'common/src/main/resources/assets/cobblemon/lang/en_us.json';

const toID = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

/** The tagged Cobblemon release: every species file and the English names (for item IDs). */
async function cobblemon() {
  const dir = await mkdtemp(join(tmpdir(), 'adibdex-cobblemon-'));
  try {
    const git = (...gitArgs) => execFileSync('git', gitArgs, { cwd: dir, stdio: 'pipe' });
    git('init', '-q');
    git('remote', 'add', 'origin', 'https://gitlab.com/cable-mc/cobblemon.git');
    git('sparse-checkout', 'set', '--no-cone', `/${SPECIES_PATH}/`, `/${LANG_PATH}`);
    git(
      'fetch',
      '-q',
      '--depth',
      '1',
      '--filter=blob:none',
      'origin',
      `refs/tags/${COBBLEMON_TAG}`,
    );
    git('checkout', '-q', 'FETCH_HEAD');
    const root = join(dir, SPECIES_PATH);
    const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.json'));
    const species = await Promise.all(
      files.map(async (file) => ({
        slug: file
          .split(/[\\/]/)
          .pop()
          .replace(/\.json$/, ''),
        ...JSON.parse(await readFile(join(root, file), 'utf8')),
      })),
    );
    const lang = JSON.parse(await readFile(join(dir, LANG_PATH), 'utf8'));
    return { species, lang };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const catalog = JSON.parse(await readFile('public/data/catalog.json', 'utf8'));
const casual = JSON.parse(await readFile('public/data/teambuilder/casual.json', 'utf8'));
const knownMoves = new Set(Object.keys(casual.moves));

const { species, lang } = await cobblemon();
const implemented = new Map(
  species.filter((s) => s.implemented).map((s) => [s.nationalPokedexNumber, s]),
);
const learnset = (moves) =>
  new Set((moves ?? []).map((m) => toID(m.split(':').pop())).filter((m) => knownMoves.has(m)));

/** Team Builder ID → the words that give it in Cobblemon, and its moves there. */
const pokemon = {};
const moves = {};
const REGIONAL = /-(alola|galar|hisui|paldea)(-|$)/;
for (const entry of catalog.entries) {
  if (entry.category !== 'base' && entry.category !== 'regional') continue;
  const mod = implemented.get(entry.baseId ?? entry.id);
  if (!mod) continue;
  let words = mod.slug;
  let modMoves = mod.moves;
  if (entry.category === 'regional') {
    // "darmanitan-galar-standard" → "galarstandard".
    const match = REGIONAL.exec(entry.name);
    const suffix = match && toID(entry.name.slice(match.index));
    if (!suffix) continue;
    // The form whose name starts the catalog's suffix: "Paldea-Combat" for
    // "tauros-paldea-combat-breed". Cobblemon's "-Bias" forms only steer spawns.
    const form = (mod.forms ?? [])
      .filter((f) => !f.battleOnly && !/bias/i.test(f.name) && suffix.startsWith(toID(f.name)))
      .sort((a, b) => toID(b.name).length - toID(a.name).length)[0];
    if (!form?.aspects?.length) continue;
    words = [mod.slug, ...form.aspects].join(' ');
    modMoves = form.moves ?? mod.moves;
  }
  const id = toID(entry.name);
  pokemon[id] = words;
  // What changes from the moves it learns in the games: Cobblemon keeps one learnset per form.
  const inGames = new Set(entry.moves.map(toID).filter((m) => knownMoves.has(m)));
  const inMod = learnset(modMoves);
  const add = [...inMod].filter((m) => !inGames.has(m)).sort();
  const drop = [...inGames].filter((m) => !inMod.has(m)).sort();
  if (add.length || drop.length)
    moves[id] = { ...(add.length ? { add } : {}), ...(drop.length ? { drop } : {}) };
}

// Held items: the Team Builder ID of each item Cobblemon has, and its Minecraft item ID.
const modItems = new Map(
  Object.keys(lang)
    .map((key) => /^item\.cobblemon\.([a-z0-9_]+)$/.exec(key)?.[1])
    .filter(Boolean)
    .map((item) => [toID(item), `cobblemon:${item}`]),
);
const items = Object.fromEntries(
  Object.keys(casual.items)
    .filter((id) => modItems.has(id))
    .sort()
    .map((id) => [id, modItems.get(id)]),
);

const data = {
  version: 1,
  generatedAt: new Date().toISOString(),
  cobblemon: {
    version: COBBLEMON_TAG,
    source: `https://gitlab.com/cable-mc/cobblemon/-/tree/${COBBLEMON_TAG}`,
    species: implemented.size,
    total: species.length,
    pokemon,
    moves,
    items,
  },
  pixelmon: {
    version: PIXELMON_VERSION,
    source: 'https://pixelmonmod.com/wiki/Available_Pok%C3%A9mon',
  },
};
await writeFile('public/data/teambuilder/mods.json', `${JSON.stringify(data)}\n`);
console.log(
  `mods.json: Cobblemon ${COBBLEMON_TAG}, ${implemented.size}/${species.length} species, ` +
    `${Object.keys(pokemon).length} Team Builder entries, ${Object.keys(items).length} items.`,
);
