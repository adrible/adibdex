// "Na AdibDex": what only this site says about each Pokémon, for its prerendered page. It comes
// from the site's own data: base stat comparisons, Pokémon Champions legality and aggregated usage
// (Showdown rules, Smogon usage statistics; never written analyses) and the daily games' fame.
import { readFile } from 'node:fs/promises';
import { searchTypeName } from '../src/lib/pokemon-search.ts';

const STAT_NAMES = {
  hp: 'o HP',
  attack: 'o Ataque',
  defense: 'a Defesa',
  spAtk: 'o Ataque especial',
  spDef: 'a Defesa especial',
  speed: 'a Velocidade',
};
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const FORMAT_NAMES = { vgc: 'VGC (duplas)', bss: 'BSS (simples)' };

const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const percent = (value) => `${(value * 100).toFixed(1).replace('.', ',')}%`;
const monthName = (month) => {
  const [year, number] = month.split('-').map(Number);
  return `${MONTHS[number - 1]} de ${year}`;
};
const listPt = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
const statTotal = (entry) =>
  Object.values(entry.stats ?? {}).reduce((sum, value) => sum + (Number(value) || 0), 0);

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export async function loadInsightData(entries, dataDir = 'public/data') {
  const [champions, vgc, bss, games] = await Promise.all([
    readJson(`${dataDir}/teambuilder/champions.json`),
    readJson(`${dataDir}/teambuilder/champions-vgc-usage.json`),
    readJson(`${dataDir}/teambuilder/champions-bss-usage.json`),
    readJson(`${dataDir}/games/pokemon.json`),
  ]);
  const showdown = new Map(champions.pokemon.map((mon) => [mon.id, mon]));
  const species = entries.filter((entry) => entry.id === (entry.baseId || entry.id));
  return {
    champions,
    showdown,
    usage: { vgc, bss },
    fame: new Map(games.pokemon.map((mon) => [mon.id, mon.fame])),
    totals: species.map(statTotal).sort((a, b) => a - b),
  };
}

/** The Pokémon Champions entry (Showdown id) of a catalog entry, if it is legal there. */
export function championsEntry(entry, data) {
  const exact = data.showdown.get(entry.name.replaceAll('-', ''));
  if (exact) return exact;
  // Default forms with a suffix in PokeAPI (pyroar-male, aegislash-shield, mimikyu-disguised…).
  if (entry.baseId && entry.baseId !== entry.id) return undefined;
  return data.champions.pokemon.find((mon) => mon.dexId === entry.id && !/mega/.test(mon.id));
}

function statsParagraph(name, entry, data) {
  const stats = Object.entries(entry.stats ?? {});
  if (!stats.length) return '';
  const total = statTotal(entry);
  const below = data.totals.filter((value) => value < total).length;
  const share = Math.round((below / data.totals.length) * 100);
  const sorted = [...stats].sort((a, b) => b[1] - a[1]);
  const [best, bestValue] = sorted[0];
  const [worst, worstValue] = sorted.at(-1);
  const balance =
    bestValue === worstValue
      ? 'Todos os atributos base têm o mesmo valor.'
      : `O atributo mais alto é ${STAT_NAMES[best]} (${bestValue}), e o mais baixo, ${STAT_NAMES[worst]} (${worstValue}).`;
  return `<p>Com ${total} pontos de atributos base no total, ${escape(name)} supera ${share}% das espécies da Pokédex Nacional. ${balance}</p>`;
}

function championsParagraphs(name, mon, data) {
  if (!mon) {
    return `<p>${escape(name)} não está liberado no Pokémon Champions no regulamento atual, mas pode entrar em times do modo casual do <a href="/teambuilder/">Team Builder</a>, para os jogos em que aparece.</p>`;
  }
  const formats = data.champions.formats.map(({ label }) => label).join(' e ');
  const paragraphs = [
    `<p>${escape(name)} pode ser usado no Pokémon Champions (${escape(formats)}), no nível 50. Monte um time com ele no <a href="/teambuilder/">Team Builder</a>, que analisa fraquezas, cobertura e velocidade.</p>`,
  ];
  const moveName = (id) => data.champions.moves[id]?.name ?? id;
  const itemName = (id) => data.champions.items[id]?.name ?? id;
  const monName = (id) => data.showdown.get(id)?.name ?? id;
  for (const [format, usage] of Object.entries(data.usage)) {
    const stats = usage.pokemon[mon.id];
    if (!stats) continue;
    const moves = stats.moves.slice(0, 4).map(([id]) => escape(moveName(id)));
    const item = stats.items[0] && escape(itemName(stats.items[0][0]));
    const partners = stats.teammates.slice(0, 3).map(([id]) => escape(monName(id)));
    paragraphs.push(
      `<p>No ${FORMAT_NAMES[format]}, apareceu em ${percent(stats.usage)} dos times das partidas ranqueadas de ${monthName(usage.month)} (rating acima de ${usage.cutoff}, estatísticas agregadas do Smogon).` +
        (moves.length ? ` Golpes mais usados: ${listPt(moves)}.` : '') +
        (item ? ` Item mais comum: ${item}.` : '') +
        (partners.length ? ` Parceiros mais frequentes: ${listPt(partners)}.` : '') +
        '</p>',
    );
  }
  return paragraphs.join('');
}

function gamesParagraph(name, entry, data) {
  const fame = data.fame.get(entry.id);
  if (fame === undefined) return '';
  const verdict =
    fame >= 70
      ? 'é um dos Pokémon mais lembrados, então como resposta rende poucos pontos de raridade'
      : fame >= 40
        ? 'fica no meio-termo, nem dos mais lembrados nem dos esquecidos'
        : 'é pouco lembrado, então quando cumpre a condição vale muitos pontos de raridade';
  return `<p>Nos jogos diários da AdibDex, como o <a href="/jogos/sudomon/">Sudomon</a> e o <a href="/jogos/pokrillion/">Pokrillion</a>, ${escape(name)} tem fama ${fame} de 100: ${verdict}.</p>`;
}

function typeParagraph(name, entry, entries, displayName) {
  const types = entry.types ?? [];
  if (!types.length) return '';
  const same = entries.filter(
    (other) =>
      other.id !== entry.id &&
      (other.types ?? []).length === types.length &&
      types.every((type) => other.types.includes(type)),
  );
  const label = types.map((type) => escape(searchTypeName(type))).join(' / ');
  const typing = types.length === 1 ? `só do tipo ${label}` : `com a combinação ${label}`;
  if (!same.length) return `<p>Nenhum outro Pokémon ou forma é ${typing}.</p>`;
  const shown = same
    .slice(0, 6)
    .map((other) => `<a href="/pokemon/${other.id}/">${escape(displayName(other.name))}</a>`);
  const more = same.length > shown.length ? `, entre ${same.length} Pokémon e formas` : '';
  return `<p>Outros Pokémon ${typing}: ${shown.join(', ')}${more}.</p>`;
}

/** The "Na AdibDex" section of a Pokémon's prerendered page. */
export function pokemonInsights(name, entry, entries, data, displayName) {
  const parts = [
    statsParagraph(name, entry, data),
    typeParagraph(name, entry, entries, displayName),
    championsParagraphs(name, championsEntry(entry, data), data),
    gamesParagraph(name, entry, data),
  ].filter(Boolean);
  return `<h2>Na AdibDex</h2>${parts.join('')}`;
}
