import { GENERATIONS, UPCOMING_GENERATION } from '@/lib/pokemon/constants';
import { getSiteLanguage, localized } from '@/lib/language';
import { pokemonSearchDescription } from '@/lib/pokemon-search';
import { LINK_PREVIEW, previewImageFor } from '@/lib/link-preview';
import { INFO_PAGES, INFO_PATHS, type InfoPageId } from '@/lib/site-info';
import { pokemonName } from '@/lib/pokemon-name';
import { GUIDES_INDEX, GUIDES_PATH, findArticle } from '@/lib/articles';

export const SITE_URL = 'https://adibdex.com';
export const SITE_TITLE = localized(
  'AdibDex — Uma Pokédex de visual único',
  'AdibDex — A Pokédex with a unique look',
);
export const SITE_DESCRIPTION = localized(
  'Explore Pokémon, evoluções, ataques e habilidades em uma Pokédex interativa inspirada nos jogos.',
  'Explore Pokémon, evolutions, moves, and abilities in an interactive Pokédex inspired by the games.',
);

type PokemonPage = {
  name: string;
  speciesId: number;
  types?: string[];
  height?: number;
  weight?: number;
};

function formatPokemonName(name: string) {
  const regionMatch = /^(.*)-(alola|galar|hisui|paldea)$/.exec(name);
  if (regionMatch) {
    const pokemon = regionMatch[1].split('-').map(capitalize).join(' ');
    const region = capitalize(regionMatch[2]);
    return getSiteLanguage() === 'pt' ? `${pokemon} de ${region}` : `${region} ${pokemon}`;
  }

  return pokemonName(name);
}

function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const upcomingGenerationDescription = () =>
  localized(
    `Geração 10 da Pokédex: ${UPCOMING_GENERATION.games}, previstos para ${UPCOMING_GENERATION.year} no ${UPCOMING_GENERATION.platform}, com os iniciais Browt, Pombon e Gecqua. Os novos Pokémon entram na AdibDex quando os jogos forem lançados.`,
    `Generation 10 of the Pokédex: ${UPCOMING_GENERATION.games}, planned for ${UPCOMING_GENERATION.year} on ${UPCOMING_GENERATION.platform}, with the starters Browt, Pombon and Gecqua. The new Pokémon join AdibDex once the games are out.`,
  );

export function getPageMetadata(pathname: string, pokemon?: PokemonPage) {
  const path = pathname.replace(/\/+$/, '') || '/';
  let title = SITE_TITLE;
  let description = SITE_DESCRIPTION;
  let canonicalPath = path;
  let indexable = true;
  const catalogs: Record<string, [string, string]> = {
    '/national': [
      localized('Pokédex Nacional', 'National Pokédex'),
      localized(
        'Explore todos os Pokémon da National Dex e suas formas regionais. Filtre por tipo, jogo, habilidade e ataque aprendido na AdibDex.',
        'Explore every Pokémon in the National Pokédex and their regional forms. Filter by type, game, ability, and learned move in AdibDex.',
      ),
    ],
    '/regional-forms': [
      localized('Formas regionais', 'Regional forms'),
      localized(
        'Conheça as formas de Alola, Galar, Hisui e Paldea na AdibDex e compare tipos, atributos e ataques.',
        'Explore forms from Alola, Galar, Hisui, and Paldea in AdibDex and compare types, stats, and moves.',
      ),
    ],
    '/mega': [
      localized('Mega Evoluções e formas Primal', 'Mega Evolution and Primal forms'),
      localized(
        'Explore Mega Evoluções e formas Primal na AdibDex: tipos, atributos, habilidades e detalhes de cada Pokémon.',
        'Explore Mega Evolution and Primal forms in AdibDex, including each Pokémon’s types, stats, abilities, and details.',
      ),
    ],
    '/gmax': [
      'Gigantamax',
      localized(
        'Explore as formas Gigantamax na AdibDex e consulte tipos, atributos e detalhes dos Pokémon.',
        'Explore Gigantamax forms in AdibDex and view Pokémon types, stats, and details.',
      ),
    ],
  };
  const catalog = catalogs[path];
  const infoPage = (Object.keys(INFO_PATHS) as InfoPageId[]).find((id) => INFO_PATHS[id] === path);
  const generationMatch = /^\/generation\/(\d+)$/.exec(path);
  const pokemonMatch = /^\/pokemon\/([1-9]\d*)$/.exec(path);
  if (catalog) {
    title = `${catalog[0]} — AdibDex`;
    description = catalog[1];
  } else if (infoPage) {
    const text = INFO_PAGES[infoPage][getSiteLanguage()];
    title = `${text.title} — AdibDex`;
    description = text.description;
  } else if (generationMatch) {
    const generation = GENERATIONS.find((g) => g.id === Number(generationMatch[1]));
    if (Number(generationMatch[1]) === UPCOMING_GENERATION.id) {
      title = `${UPCOMING_GENERATION.name} — AdibDex`;
      description = upcomingGenerationDescription();
      canonicalPath = `/generation/${UPCOMING_GENERATION.id}`;
    } else if (generation) {
      title = `${generation.region} — AdibDex`;
      description = localized(
        `Conheça os Pokémon de ${generation.region} na AdibDex. Consulte tipos, habilidades, ataques e jogos e explore suas evoluções.`,
        `Explore Pokémon from ${generation.region} in AdibDex. View types, abilities, moves, and games, and discover their evolution paths.`,
      );
      canonicalPath = `/generation/${generation.id}`;
    } else indexable = false;
  } else if (pokemonMatch) {
    const pokemonName = pokemon ? formatPokemonName(pokemon.name) : undefined;
    const pokemonNumber = pokemon?.speciesId ?? Number(pokemonMatch[1]);
    const paddedNumber = String(pokemonNumber).padStart(4, '0');
    title = pokemonName
      ? localized(
          `${pokemonName} (Pokémon) #${paddedNumber} — tipos, fraquezas e evoluções | AdibDex`,
          `${pokemonName} (Pokémon) #${paddedNumber} — types, weaknesses, and evolution | AdibDex`,
        )
      : localized(`Pokémon #${pokemonMatch[1]} — AdibDex`, `Pokémon #${pokemonMatch[1]} — AdibDex`);
    description = pokemonName
      ? pokemonSearchDescription(pokemonName, paddedNumber, pokemon ?? {}, getSiteLanguage())
      : localized(
          `Consulte tipos, atributos, habilidades, ataques por jogo e evoluções do Pokémon #${pokemonMatch[1]} na AdibDex.`,
          `View types, stats, abilities, moves by game, and evolution for Pokémon #${pokemonMatch[1]} in AdibDex.`,
        );
  } else if (path === '/jogos' || path.startsWith('/jogos/')) {
    const game = path.split('/')[2];
    title =
      game === 'sudomon'
        ? localized(
            'Sudomon, o desafio diário de Pokémon — AdibDex',
            'Sudomon, the daily Pokémon grid — AdibDex',
          )
        : game === 'quem-e-esse-pokemon'
          ? localized(
              'Quem é esse Pokémon? Desafio diário — AdibDex',
              "Who's that Pokémon? Daily challenge — AdibDex",
            )
          : game === 'dailymon'
            ? localized(
                'Dailymon, o Pokémon do dia pelas pistas — AdibDex',
                "Dailymon, today's Pokémon from clues — AdibDex",
              )
            : game === 'pokrillion'
              ? localized(
                  'Pokrillion, perguntas diárias de Pokémon — AdibDex',
                  'Pokrillion, daily Pokémon questions — AdibDex',
                )
              : game === 'mestre-pokemon'
                ? localized(
                    'Mestre Pokémon: será que você consegue? — AdibDex',
                    'Pokémon Master: can you make it? — AdibDex',
                  )
                : game === 'tic-poke-toe'
                  ? 'Tic Poke Toe — AdibDex'
                  : game === 'randomizer'
                    ? localized(
                        'Randomizer de times Pokémon — AdibDex',
                        'Pokémon team randomizer — AdibDex',
                      )
                    : localized('Jogos de Pokémon — AdibDex', 'Pokémon games — AdibDex');
    description =
      game === 'randomizer'
        ? localized(
            'Sorteie um time de 6 Pokémon, sem critério ou com os filtros da Pokédex: tipo, região, jogo, estágio, lendários e mais. Trave os que quiser manter e abra o time no Team Builder.',
            'Draw a random team of 6 Pokémon, with no criteria or with the Pokédex filters: type, region, game, stage, legendaries and more. Lock the ones you want to keep and open the team in the Team Builder.',
          )
        : localized(
            'Jogos de Pokémon: Sudomon (grade com raridade), Pokrillion (a resposta rara vale mais), Quem é esse Pokémon? (pela silhueta), Dailymon (pelas pistas), Tic Poke Toe (jogo da velha) e Mestre Pokémon (monte o time e enfrente ginásios, liga e campeão).',
            "Pokémon games: Sudomon (rarity grid), Pokrillion (rare answers score more), Who's that Pokémon? (by silhouette), Dailymon (by clues), Tic Poke Toe and Pokémon Master (build a team and face gyms, league and champion).",
          );
    canonicalPath = game ? `/jogos/${game}` : '/jogos';
    // Deeper pages (the secret Mt. Silver battle) stay out of search.
    indexable =
      !game ||
      (!path.split('/')[3] &&
        [
          'sudomon',
          'quem-e-esse-pokemon',
          'dailymon',
          'pokrillion',
          'tic-poke-toe',
          'mestre-pokemon',
          'randomizer',
        ].includes(game));
  } else if (path === '/extras' || path.startsWith('/extras/')) {
    const tool = path.split('/')[2];
    if (tool === 'nuzlocke') {
      title = localized('Nuzlocke Tracker — AdibDex', 'Nuzlocke Tracker — AdibDex');
      description = localized(
        'Acompanhe seu desafio Nuzlocke de Kanto a Paldea: o encontro de cada rota, quem está vivo, na Box ou derrotado, e os sobreviventes direto no Team Builder. Salvo no link, sem login.',
        'Track your Nuzlocke challenge from Kanto to Paldea: each route’s encounter, who is alive, in the Box or fainted, and the survivors straight into the Team Builder. Saved in the link, no login.',
      );
    } else if (tool === 'captura') {
      title = localized(
        'Calculadora de Captura de Pokémon — AdibDex',
        'Pokémon Catch Rate Calculator — AdibDex',
      );
      description = localized(
        'Chance exata de captura de cada Poké Ball em cada jogo de Pokémon, com a fórmula da geração: nível, HP restante, status, turno, noite, pesca e mais.',
        'Exact capture chance of every Poké Ball in each Pokémon game, with that generation’s formula: level, remaining HP, status, turn, night, fishing and more.',
      );
    } else {
      title = localized(
        'Extras: Nuzlocke Tracker e Calculadora de Captura — AdibDex',
        'Extras: Nuzlocke Tracker and Catch Rate Calculator — AdibDex',
      );
      description = localized(
        'Ferramentas para os jogos de Pokémon: acompanhe um desafio Nuzlocke rota por rota e veja a chance de captura de cada Poké Ball.',
        'Tools for the Pokémon games: track a Nuzlocke challenge route by route and see the capture chance of every Poké Ball.',
      );
    }
    canonicalPath = tool ? `/extras/${tool}` : '/extras';
    // A shared run is a copy of the tracker, not a page of its own.
    indexable = !tool || (!path.split('/')[3] && ['nuzlocke', 'captura'].includes(tool));
  } else if (path === GUIDES_PATH || path.startsWith(`${GUIDES_PATH}/`)) {
    const slug = path.split('/')[2];
    const article = findArticle(slug);
    const text = article ? article[getSiteLanguage()] : GUIDES_INDEX[getSiteLanguage()];
    title = `${text.title} — AdibDex`;
    description = text.description;
    canonicalPath = article ? `${GUIDES_PATH}/${article.slug}` : GUIDES_PATH;
    indexable = !slug || (Boolean(article) && !path.split('/')[3]);
  } else if (path === '/teambuilder' || path.startsWith('/teambuilder/')) {
    title = localized('Team Builder de Pokémon — AdibDex', 'Pokémon Team Builder — AdibDex');
    description = localized(
      'Monte times para qualquer jogo de Pokémon e para Pokémon Champions (VGC e simples): fraquezas, cobertura, Stat Points, funções em duplas, velocidade e sugestões de parceiros.',
      'Build teams for any Pokémon game and for Pokémon Champions (VGC and singles): weaknesses, coverage, Stat Points, doubles roles, speed and partner suggestions.',
    );
    canonicalPath = '/teambuilder';
    // A shared team is a copy of the builder, not a page of its own.
    indexable = path === '/teambuilder';
  } else if (path !== '/') indexable = false;
  const imageId = pokemonMatch ? pokemonMatch[1] : path === '/mega' ? '6' : '25';
  const image = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${imageId}.png`;
  // A shared link of the home page shows the latest big feature (see src/lib/link-preview.ts);
  // search results keep the site's own title and description.
  const home = path === '/';
  const preview = previewImageFor(path);
  return {
    title,
    description,
    canonical: `${SITE_URL}${canonicalPath === '/' ? '/' : `${canonicalPath}/`}`,
    indexable,
    image,
    shareTitle: home ? localized(LINK_PREVIEW.title, LINK_PREVIEW.titleEn) : title,
    shareDescription: home
      ? localized(LINK_PREVIEW.description, LINK_PREVIEW.descriptionEn)
      : description,
    shareImage: pokemonMatch || path === '/mega' ? image : preview.image,
    shareImageAlt: pokemonMatch || path === '/mega' ? title : preview.alt,
  };
}

export function applyPageMetadata(metadata: ReturnType<typeof getPageMetadata>) {
  const { title, description, canonical, indexable, image } = metadata;
  const { shareTitle, shareDescription, shareImage, shareImageAlt } = metadata;
  document.title = title;
  for (const [attribute, key, content] of [
    ['name', 'description', description],
    ['name', 'robots', indexable ? 'index,follow,max-image-preview:large' : 'noindex,follow'],
    ['property', 'og:title', shareTitle],
    ['property', 'og:description', shareDescription],
    ['property', 'og:url', canonical],
    ['property', 'og:image', shareImage],
    ['property', 'og:image:alt', shareImageAlt],
    ['name', 'twitter:image', shareImage],
    ['name', 'twitter:title', shareTitle],
    ['name', 'twitter:description', shareDescription],
  ]) {
    let meta = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attribute, key);
      document.head.appendChild(meta);
    }
    meta.content = content;
  }
  const pageData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    primaryImageOfPage: {
      '@type': 'ImageObject',
      contentUrl: image,
      url: image,
      caption: title,
    },
    isPartOf: { '@id': `${SITE_URL}/#website` },
  };
  let structured = document.head.querySelector<HTMLScriptElement>(
    'script[data-page-structured-data="true"]',
  );
  if (!structured) {
    structured = document.createElement('script');
    structured.type = 'application/ld+json';
    structured.dataset.pageStructuredData = 'true';
    document.head.appendChild(structured);
  }
  structured.textContent = JSON.stringify(pageData).replaceAll('<', '\\u003c');
  // The shared SPA shell intentionally has no homepage canonical on detail URLs.
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = canonical;
}
