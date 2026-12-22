import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pokemonSearchDescription, searchTypeName } from '../src/lib/pokemon-search.ts';
import { getDefensiveMatchups } from '../src/lib/type-effectiveness.ts';
import {
  BABY_IDS,
  FOSSIL_IDS,
  GENERATIONS,
  LEGENDARY_IDS,
  MYTHICAL_IDS,
  PARADOX_IDS,
  PSEUDO_LEGENDARY_IDS,
  STARTER_IDS,
  ULTRA_BEAST_IDS,
  VERSION_GROUP_NAMES,
} from '../src/lib/pokemon/constants.ts';

import { CONTACT_EMAIL, FEEDBACK_MAILTO, INFO_PAGES } from '../src/lib/site-info.ts';
import { ARTICLES, GUIDES_INDEX, GUIDES_PATH, articlePath } from '../src/lib/articles.ts';
import { pokemonName } from '../src/lib/pokemon-name.ts';
import {
  canonicalUrl,
  checkBuiltPages,
  origin,
  readSeoRoutes,
  renderSitemap,
} from './seo-routes.mjs';
import { loadInsightData, pokemonInsights } from './pokemon-insights.mjs';
import { LINK_PREVIEW, LINK_PREVIEW_IMAGE } from '../src/lib/link-preview.ts';
const artwork = (id) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const safeJson = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
// Same names as the app: "Mega Charizard X", "Mr. Mime", "Ho-Oh".
const displayName = pokemonName;

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defesa',
  spAtk: 'Ataque especial',
  spDef: 'Defesa especial',
  speed: 'Velocidade',
};
const STAGE_LABELS = { basic: 'Básico', stage1: 'Estágio 1', stage2: 'Estágio 2' };
const FORM_LABELS = {
  base: 'Forma padrão',
  regional: 'Forma regional',
  mega: 'Mega/Primal',
  gmax: 'Gigantamax',
  form: 'Forma alternativa',
};
const CLASSIFICATIONS = [
  [STARTER_IDS, 'Inicial'],
  [LEGENDARY_IDS, 'Lendário'],
  [MYTHICAL_IDS, 'Mítico'],
  [PSEUDO_LEGENDARY_IDS, 'Pseudolendário'],
  [ULTRA_BEAST_IDS, 'Ultracriatura'],
  [PARADOX_IDS, 'Paradoxo'],
  [BABY_IDS, 'Bebê'],
  [FOSSIL_IDS, 'Fóssil'],
];
// The build runs in Node, where the interface language may resolve to English.
const gameName = (slug) =>
  slug.endsWith('-japan')
    ? `${VERSION_GROUP_NAMES[slug].replace(/ \(.*\)$/, '')} (Japão)`
    : (VERSION_GROUP_NAMES[slug] ?? displayName(slug));
const GAME_ORDER = Object.keys(VERSION_GROUP_NAMES);
const multiplier = (value) => `${String(value).replace('.', ',')}×`;
const typeList = (items) =>
  items
    .map(({ type, multiplier: value }) => `${escape(searchTypeName(type))} (${multiplier(value)})`)
    .join(', ');

function pokemonSummary(entry, description, byId, entries, gameSets, insights) {
  const name = displayName(entry.name);
  const speciesId = entry.baseId || entry.id;
  const number = String(speciesId).padStart(4, '0');
  const statValues = Object.entries(entry.stats ?? {});
  const stats = statValues
    .map(([key, value]) => `<dt>${STAT_LABELS[key] ?? escape(key)}</dt><dd>${escape(value)}</dd>`)
    .join('');
  const total = statValues.reduce((sum, [, value]) => sum + (Number(value) || 0), 0);
  const abilities = (entry.abilities ?? [])
    .map(({ name, isHidden }) => `${escape(displayName(name))}${isHidden ? ' (oculta)' : ''}`)
    .join(', ');
  const types = (entry.types ?? []).map((type) => escape(searchTypeName(type))).join(' / ');
  const { weaknesses, resistances, immunities } = getDefensiveMatchups(entry.types ?? []);
  const matchups = [
    weaknesses.length && `<li>Fraquezas: ${typeList(weaknesses)}</li>`,
    resistances.length && `<li>Resistências: ${typeList(resistances)}</li>`,
    immunities.length &&
      `<li>Imunidades: ${immunities.map((type) => escape(searchTypeName(type))).join(', ')}</li>`,
  ]
    .filter(Boolean)
    .join('');
  const classifications = CLASSIFICATIONS.filter(([ids]) => ids.has(speciesId)).map(
    ([, label]) => label,
  );
  const profile = [
    types && `<li>Tipo: ${types}</li>`,
    `<li>Forma: ${FORM_LABELS[entry.category] ?? escape(entry.category)}</li>`,
    entry.category === 'base' &&
      `<li>Estágio evolutivo: ${STAGE_LABELS[entry.evolutionStage] ?? STAGE_LABELS.basic}</li>`,
    classifications.length && `<li>Classificação: ${classifications.join(', ')}</li>`,
  ]
    .filter(Boolean)
    .join('');
  const forms = entries
    .filter((other) => (other.baseId || other.id) === speciesId && other.id !== entry.id)
    .map(
      (other) =>
        `<li><a href="/pokemon/${other.id}/">${escape(displayName(other.name))}</a> — ${FORM_LABELS[other.category] ?? escape(other.category)}</li>`,
    )
    .join('');
  const moves = entry.moves ?? [];
  const learnedIn = new Set((entry.moveGames ?? []).flatMap((index) => gameSets[index] ?? []));
  const games = GAME_ORDER.filter((game) => learnedIn.has(game))
    .map((game) => escape(gameName(game)))
    .join(', ');
  const region = GENERATIONS.find(
    ({ pokemonRange: [first, last] }) => speciesId >= first && speciesId <= last,
  );
  const related = [entry.id - 1, entry.id + 1]
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((other) => `<a href="/pokemon/${other.id}/">${escape(displayName(other.name))}</a>`)
    .join(' · ');
  // This visible initial content is replaced by React, so users never see duplicate facts.
  return `<main class="container prerender"><nav><a href="/">AdibDex</a> · <a href="/national/">Pokédex Nacional</a>${region ? ` · <a href="/generation/${region.id}/">${escape(region.region)}</a>` : ''}</nav>
    <article><h1>${escape(name)} #${number}</h1><p>${escape(description)}</p>
    <img src="${artwork(entry.id)}" alt="${escape(name)}" width="240" height="240" />
    <h2>Perfil</h2><ul>${profile}</ul>
    ${abilities ? `<h2>Habilidades</h2><p>${abilities}</p>` : ''}
    ${stats ? `<h2>Atributos base</h2><dl>${stats}</dl><p>Total: ${total}</p>` : ''}
    ${matchups ? `<h2>Fraquezas e resistências</h2><ul>${matchups}</ul>` : ''}
    ${forms ? `<h2>Outras formas</h2><ul>${forms}</ul>` : ''}
    ${games ? `<h2>Jogos com ataques registrados</h2><p>${games}</p>` : ''}
    ${moves.length ? `<h2>Ataques aprendidos (${moves.length})</h2><p>${moves.map((move) => escape(displayName(move))).join(', ')}</p>` : ''}
    ${pokemonInsights(name, entry, entries, insights, displayName)}
    <p>Consulte os métodos de aprendizado por jogo, a linha evolutiva e as localizações na ficha interativa.</p>
    </article><nav aria-label="Outros Pokémon">${related}</nav></main>`;
}

const catalogDescriptions = {
  '/': 'Explore Pokémon, evoluções, ataques e habilidades em uma Pokédex interativa inspirada nos jogos.',
  '/national': 'Explore todos os Pokémon da Pokédex Nacional na AdibDex.',
  '/regional-forms': 'Conheça as formas regionais dos Pokémon na AdibDex.',
  '/mega': 'Explore Mega Evoluções e formas Primal na AdibDex.',
  '/gmax': 'Explore as formas Gigantamax na AdibDex.',
};

// What the home offers besides the Pokédex: the site's own tools, linked before JavaScript too.
const HOME_FEATURES = `<section><h2>Pokédex</h2><p>Fichas de todos os Pokémon da Pokédex Nacional, das formas regionais, das Mega Evoluções e das formas Gigantamax, com tipos, fraquezas e resistências, atributos base, habilidades, ataques aprendidos em cada jogo, linha evolutiva e localizações. Use a busca para encontrar um Pokémon, um ataque, uma habilidade ou um tipo, ou navegue pelas regiões, de Kanto a Paldea.</p></section>
    <section><h2><a href="/teambuilder/">Team Builder</a></h2><p>Monte times para qualquer jogo da série ou para o Pokémon Champions, em duplas (VGC) ou simples (BSS). A AdibDex analisa a defesa por tipo, a cobertura dos golpes, a velocidade no nível 50 e as funções de cada membro, e sugere parceiros, golpes e itens. O time fica salvo no próprio link, sem precisar de conta.</p></section>
    <section><h2><a href="/jogos/">Jogos diários</a></h2><p>Desafios novos todo dia, iguais para todo mundo: <a href="/jogos/sudomon/">Sudomon</a>, uma grade em que cada quadrado pede um Pokémon que cumpra duas condições; <a href="/jogos/quem-e-esse-pokemon/">Quem é esse Pokémon?</a>, pela silhueta; <a href="/jogos/dailymon/">Dailymon</a>, pelas pistas; <a href="/jogos/pokrillion/">Pokrillion</a>, em que a resposta mais rara vale mais; <a href="/jogos/tic-poke-toe/">Tic Poke Toe</a>, um jogo da velha para duas pessoas; e <a href="/jogos/mestre-pokemon/">Mestre Pokémon</a>, em que o seu time enfrenta ginásios, liga e campeão.</p></section>
    <section><h2><a href="/jogos/randomizer/">Randomizer</a></h2><p>Sorteie um time de 6 Pokémon sem critério nenhum ou com os mesmos filtros da Pokédex, como só tipo Água, só de uma região ou só lendários. Trave os que quiser manter, sorteie o resto de novo e abra o time no Team Builder.</p></section>
    <section><h2><a href="/extras/">Extras</a></h2><p>Ferramentas para quem está jogando: o <a href="/extras/nuzlocke/">Nuzlocke Tracker</a> registra o encontro de cada rota, de Kanto a Paldea, quem está vivo, na Box ou derrotado, e manda os sobreviventes para o Team Builder; a <a href="/extras/captura/">Calculadora de Captura</a> mostra a chance exata de cada Poké Ball do jogo, pela fórmula da geração.</p></section>
    <section><h2><a href="/guias/">Guias</a></h2><p>Textos escritos para a AdibDex sobre o que mais aparece na hora de jogar: <a href="/guias/tabela-de-tipos/">tabela de tipos</a>, <a href="/guias/como-montar-um-time/">como montar um time</a>, <a href="/guias/nuzlocke/">Nuzlocke</a>, <a href="/guias/como-capturar-pokemon/">captura de lendários</a>, <a href="/guias/mecanicas-de-batalha/">Mega Evolução, Golpes Z, Dynamax e Terastal</a>, <a href="/guias/formas-regionais/">formas regionais</a> e <a href="/guias/pokemon-champions/">Pokémon Champions</a>.</p></section>`;

function catalogSummary(route, title, description, entries, catalogs) {
  const { path, category, pokemonRange } = route;
  const items = entries.filter((entry) => {
    if (path === '/national') return true;
    if (path === '/') return [1, 4, 7, 25].includes(entry.id);
    if (category) return entry.category === category;
    if (!pokemonRange) return false;
    const [first, last] = pokemonRange;
    return entry.category === 'base' && entry.id >= first && entry.id <= last;
  });
  const links = catalogs
    .filter((catalog) => catalog.path !== path)
    .map(
      (catalog) =>
        `<a href="${new URL(canonicalUrl(catalog.path)).pathname}">${escape(catalog.title)}</a>`,
    )
    .join(' · ');
  return `<main class="container prerender"><h1>${escape(title)}</h1><p>${escape(description)}</p>
    ${path === '/' ? HOME_FEATURES : ''}
    <nav aria-label="Catálogos">${links}</nav>
    <nav aria-label="Informações">${INFO_NAV}</nav>
    <ul>${items.map((entry) => `<li><a href="/pokemon/${entry.id}/">${escape(displayName(entry.name))}</a> — ${entry.types.map((type) => escape(searchTypeName(type))).join(' / ')}</li>`).join('')}</ul></main>`;
}

const INFO_NAV = `<a href="${GUIDES_PATH}/">Guias</a> · <a href="/sobre/">Sobre</a> · <a href="/contato/">Contato</a> · <a href="/privacidade/">Privacidade</a>`;

// Full text of "Sobre", "Contato" and "Privacidade" in the initial HTML, for crawlers and ad reviewers.
function infoSummary(route) {
  const text = INFO_PAGES[route.info].pt;
  const sections = text.sections
    .map(
      (section) =>
        `<section><h2>${escape(section.heading)}</h2>${section.paragraphs.map((p) => `<p>${escape(p)}</p>`).join('')}` +
        (section.list
          ? `<ul>${section.list.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`
          : '') +
        (section.links
          ? `<ul>${section.links.map((link) => `<li><a href="${escape(link.href)}">${escape(link.label)}</a></li>`).join('')}</ul>`
          : '') +
        '</section>',
    )
    .join('');
  return `<main class="container prerender"><h1>${escape(text.title)}</h1><p>${escape(text.intro)}</p>${sections}
    <p><a href="${escape(FEEDBACK_MAILTO)}">Enviar feedback: ${escape(CONTACT_EMAIL)}</a></p>
    <nav aria-label="Páginas"><a href="/">Início</a> · ${INFO_NAV}</nav></main>`;
}

const sectionHtml = (section) =>
  `<section><h2>${escape(section.heading)}</h2>${section.paragraphs.map((p) => `<p>${escape(p)}</p>`).join('')}` +
  (section.list
    ? `<ul>${section.list.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`
    : '') +
  '</section>';
const guideLinks = (articles) =>
  `<ul>${articles.map((article) => `<li><a href="${articlePath(article.slug)}/">${escape(article.pt.title)}</a>: ${escape(article.pt.summary)}</li>`).join('')}</ul>`;

// Full text of the guides ("Guias") in the initial HTML, for crawlers and ad reviewers.
function guidesSummary(route) {
  const { article } = route;
  if (!article) {
    const text = GUIDES_INDEX.pt;
    return `<main class="container prerender"><nav><a href="/">AdibDex</a></nav><h1>${escape(text.title)}</h1><p>${escape(text.intro)}</p>
    ${guideLinks(ARTICLES)}
    <nav aria-label="Informações">${INFO_NAV}</nav></main>`;
  }
  const text = article.pt;
  const [year, month, day] = article.updated.split('-');
  const related = article.related
    .map((link) => `<li><a href="${escape(link.path)}">${escape(link.pt)}</a></li>`)
    .join('');
  return `<main class="container prerender"><nav><a href="/">AdibDex</a> · <a href="${GUIDES_PATH}/">Guias</a></nav>
    <article><h1>${escape(text.title)}</h1><p>Atualizado em <time datetime="${article.updated}">${day}/${month}/${year}</time></p>
    <p>${escape(text.intro)}</p>${text.sections.map(sectionHtml).join('')}
    <section><h2>Na AdibDex</h2><ul>${related}</ul></section></article>
    <h2>Outros guias</h2>${guideLinks(ARTICLES.filter((other) => other !== article))}
    <nav aria-label="Informações">${INFO_NAV}</nav></main>`;
}

function pageMetadata(route) {
  const { path, entry, title, info, description, guides, article } = route;
  if (guides || article) {
    const text = article ? article.pt : GUIDES_INDEX.pt;
    return { title: `${text.title} — AdibDex`, description: text.description, imageId: 25 };
  }
  if (info) {
    const text = INFO_PAGES[info].pt;
    return { title: `${text.title} — AdibDex`, description: text.description, imageId: 25 };
  }
  if (entry) {
    const name = displayName(entry.name);
    const number = String(entry.baseId || entry.id).padStart(4, '0');
    return {
      title: `${name} (Pokémon) #${number} — tipos, fraquezas e evoluções | AdibDex`,
      description: pokemonSearchDescription(name, number, entry),
      imageId: entry.id,
    };
  }
  return {
    title: path === '/' ? 'AdibDex — Uma Pokédex de visual único' : `${title} — AdibDex`,
    description:
      description ??
      catalogDescriptions[path] ??
      `Conheça os Pokémon de ${title} na AdibDex. Consulte tipos, habilidades, ataques, jogos e evoluções.`,
    imageId: path === '/mega' ? 6 : 25,
  };
}

export async function generateMetadataPages({ outDir = 'dist', catalogPath } = {}) {
  const html = await readFile(join(outDir, 'index.html'), 'utf8');
  const { entries, catalogs, routes, gameSets } = await readSeoRoutes(catalogPath);
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const insights = await loadInsightData(entries);

  for (const route of routes) {
    const { path, entry } = route;
    const { title, description, imageId } = pageMetadata(route);
    const canonical = canonicalUrl(path);
    // A shared link of the home page shows the latest big feature (src/lib/link-preview.ts);
    // search results keep the page's own title and description.
    const home = path === '/';
    const shareTitle = home ? LINK_PREVIEW.title : title;
    const shareDescription = home ? LINK_PREVIEW.description : description;
    const shareImage = home ? LINK_PREVIEW_IMAGE : artwork(imageId);
    const shareImageAlt = home
      ? LINK_PREVIEW.imageAlt
      : `${displayName(byId.get(imageId)?.name ?? 'Pokémon')} — Pokémon #${String(imageId).padStart(4, '0')}`;
    let page = html.replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`);
    page = page.replace(
      /(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/,
      `$1${escape(description)}$2`,
    );
    for (const [attribute, key, value] of [
      ['property', 'og:title', shareTitle],
      ['property', 'og:description', shareDescription],
      ['property', 'og:url', canonical],
      ['property', 'og:image', shareImage],
      ['property', 'og:image:alt', shareImageAlt],
      ['name', 'twitter:title', shareTitle],
      ['name', 'twitter:description', shareDescription],
      ['name', 'twitter:image', shareImage],
    ]) {
      const pattern = new RegExp(`(<meta\\s+${attribute}="${key}"\\s+content=")[^"]*("\\s*\\/?>)`);
      if (!pattern.test(page)) throw new Error(`Missing ${key} metadata`);
      page = page.replace(pattern, `$1${escape(value)}$2`);
    }
    const pageData = safeJson({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      primaryImageOfPage: {
        '@type': 'ImageObject',
        contentUrl: artwork(imageId),
        url: artwork(imageId),
        caption: `${displayName(byId.get(imageId)?.name ?? 'Pokémon')} — AdibDex`,
      },
      isPartOf: { '@id': `${origin}/#website` },
    });
    page = page.replace(
      /<script\s+type="application\/ld\+json"\s+data-page-structured-data="true">[\s\S]*?<\/script>/,
      `<script type="application/ld+json" data-page-structured-data="true">${pageData}</script>`,
    );
    page = page.replace('</head>', `  <link rel="canonical" href="${canonical}" />\n  </head>`);
    const content = entry
      ? pokemonSummary(entry, description, byId, entries, gameSets, insights)
      : route.info
        ? infoSummary(route)
        : route.guides || route.article
          ? guidesSummary(route)
          : catalogSummary(route, title, description, entries, catalogs);
    page = page.replace('<div id="root"></div>', `<div id="root">${content}</div>`);
    const dir = join(outDir, path.slice(1));
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), page);
  }
  await checkBuiltPages(outDir, routes);
  await writeFile(join(outDir, 'sitemap.xml'), renderSitemap(routes));
  // Cloudflare Pages serves 404.html with HTTP 404 for unknown paths.
  // Keep the React error screen while preventing indexing of missing URLs.
  const notFoundHtml = html
    .replace(/<title>[^<]*<\/title>/, '<title>Página não encontrada — AdibDex</title>')
    .replace(/(<meta\s+name="robots"\s+content=")[^"]*("\s*\/?>)/, '$1noindex,follow$2');
  await writeFile(join(outDir, '404.html'), notFoundHtml);
  console.log(`Validated HTML and generated sitemap for ${routes.length} canonical URLs.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await generateMetadataPages();
}
