import { Link } from 'react-router-dom';
import { FRESH_SEARCH_STATE } from '@/features/catalog/use-catalog-view';
import { GENERATIONS, NATIONAL_POKEDEX_SIZE, UPCOMING_GENERATION } from '@/lib/pokeapi';
import { PokedexFrame } from '@/components/PokedexFrame';
import { ChevronRight } from 'lucide-react';
import { Changelog } from '@/components/Changelog';
import { localized } from '@/lib/language';
import { NationalGlobe } from '@/components/NationalGlobe';
import { HomeSearch } from '@/components/HomeSearch';

const REGION_STARTERS: Record<string, string[]> = {
  Kanto: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/4.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/7.png',
  ],
  Johto: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/152.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/155.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/158.png',
  ],
  Hoenn: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/252.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/255.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/258.png',
  ],
  Sinnoh: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/387.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/390.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/393.png',
  ],
  Unova: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/495.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/498.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/501.png',
  ],
  Kalos: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/650.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/653.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/656.png',
  ],
  Alola: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/722.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/725.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/728.png',
  ],
  Galar: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/810.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/813.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/816.png',
  ],
  Hisui: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/722.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/155.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/501.png',
  ],
  Paldea: [
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/906.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/909.png',
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/912.png',
  ],
};

const MEGA_SPRITES = [
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10034.png', // Mega Charizard X
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10043.png', // Mega Mewtwo Y
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10059.png', // Mega Lucario
];

const GMAX_SPRITES = [
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10199.png', // Pikachu GMAX
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10196.png', // Charizard GMAX
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10202.png', // Gengar GMAX
];

const TEAMBUILDER_SPRITES = [727, 812, 445].map(
  (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
);

const GAMES_SPRITES = [201, 132, 137].map(
  (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
);

const RANDOMIZER_SPRITES = [151, 1, 800].map(
  (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
);

const EXTRAS_SPRITES = [144, 384, 1000].map(
  (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
);

const GUIDES_SPRITES = [65, 233, 448].map(
  (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
);

const SPECIAL_CATALOGS = [
  {
    path: '/regional-forms/',
    label: localized('Formas regionais', 'Regional forms'),
    sprites: [10091, 10100, 10103].map(
      (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
    ),
  },
  { path: '/mega/', label: localized('Mega Evoluções', 'Mega Evolution'), sprites: MEGA_SPRITES },
  { path: '/gmax/', label: 'Gigantamax', sprites: GMAX_SPRITES },
];

function StarterDisplay({ sprites, label }: { sprites: string[]; label: string }) {
  return (
    <div className="home-starters" aria-hidden="true">
      {sprites.map((sprite) => (
        <img key={sprite} src={sprite} alt="" loading="lazy" decoding="async" />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default function Index() {
  return (
    <PokedexFrame>
      <HomeSearch>
        <div className="home-screen-heading">
          <h2>{localized('Navegue pela Pokédex', 'Browse the Pokédex')}</h2>
          <a href="#novidades">
            {localized('Novidades', "What's new")} <ChevronRight aria-hidden="true" />
          </a>
        </div>
        <Link to="/teambuilder/" className="home-tool-strip">
          <span className="home-tool-sprites" aria-hidden="true">
            {TEAMBUILDER_SPRITES.map((sprite) => (
              <img key={sprite} src={sprite} alt="" loading="lazy" decoding="async" />
            ))}
          </span>
          <span className="home-tool-text">
            <strong>Team Builder</strong>
            <small>
              {localized(
                'Monte seu time para qualquer jogo · destaque: Pokémon Champions',
                'Build your team for any game · featuring Pokémon Champions',
              )}
            </small>
          </span>
          <ChevronRight className="home-tool-arrow" aria-hidden="true" />
        </Link>
        <Link to="/jogos/" className="home-tool-strip">
          <span className="home-tool-sprites" aria-hidden="true">
            {GAMES_SPRITES.map((sprite) => (
              <img key={sprite} src={sprite} alt="" loading="lazy" decoding="async" />
            ))}
          </span>
          <span className="home-tool-text">
            <strong>{localized('Jogos diários', 'Daily games')}</strong>
            <small>
              {localized(
                'Sudomon, Dailymon e mais · novos todo dia',
                'Sudomon, Dailymon and more · new every day',
              )}
            </small>
          </span>
          <ChevronRight className="home-tool-arrow" aria-hidden="true" />
        </Link>
        <Link to="/jogos/randomizer/" className="home-tool-strip">
          <span className="home-tool-sprites" aria-hidden="true">
            {RANDOMIZER_SPRITES.map((sprite) => (
              <img key={sprite} src={sprite} alt="" loading="lazy" decoding="async" />
            ))}
          </span>
          <span className="home-tool-text">
            <strong>Randomizer</strong>
            <small>
              {localized(
                'Sorteie um time de 6 · com ou sem filtros da Pokédex',
                'Draw a random team of 6 · with or without Pokédex filters',
              )}
            </small>
          </span>
          <ChevronRight className="home-tool-arrow" aria-hidden="true" />
        </Link>
        <Link to="/extras/" className="home-tool-strip">
          <span className="home-tool-sprites" aria-hidden="true">
            {EXTRAS_SPRITES.map((sprite) => (
              <img key={sprite} src={sprite} alt="" loading="lazy" decoding="async" />
            ))}
          </span>
          <span className="home-tool-text">
            <strong>Extras</strong>
            <small>
              {localized(
                'Nuzlocke Tracker e Calculadora de Captura',
                'Nuzlocke Tracker and Catch Rate Calculator',
              )}
            </small>
          </span>
          <ChevronRight className="home-tool-arrow" aria-hidden="true" />
        </Link>
        <Link to="/guias/" className="home-tool-strip">
          <span className="home-tool-sprites" aria-hidden="true">
            {GUIDES_SPRITES.map((sprite) => (
              <img key={sprite} src={sprite} alt="" loading="lazy" decoding="async" />
            ))}
          </span>
          <span className="home-tool-text">
            <strong>{localized('Guias', 'Guides')}</strong>
            <small>
              {localized(
                'Tabela de tipos, Nuzlocke, captura, Champions e mais',
                'Type chart, Nuzlocke, catching, Champions and more',
              )}
            </small>
          </span>
          <ChevronRight className="home-tool-arrow" aria-hidden="true" />
        </Link>
        <div className="home-region-grid">
          <Link
            to="/national/"
            state={FRESH_SEARCH_STATE}
            className="home-region-button home-region-button--national"
          >
            <div className="home-starters">
              <NationalGlobe />
            </div>
            <h3>{localized('Pokédex Nacional', 'National Pokédex')}</h3>
            <span className="home-region-code">{localized('Todas as regiões', 'All regions')}</span>
            <ChevronRight className="home-region-arrow" aria-hidden="true" />
          </Link>
          {GENERATIONS.map((gen) => (
            <Link
              key={gen.id}
              to={`/generation/${gen.id}/`}
              state={FRESH_SEARCH_STATE}
              className="home-region-button"
            >
              <StarterDisplay sprites={REGION_STARTERS[gen.region] ?? []} label={gen.region} />
              <h3>{gen.region}</h3>
              <span className="home-region-code">
                #{String(gen.pokemonRange[0]).padStart(4, '0')} — #
                {String(gen.pokemonRange[1]).padStart(4, '0')}
              </span>
              <ChevronRight className="home-region-arrow" aria-hidden="true" />
            </Link>
          ))}
          {/* Generation 10 is announced but not out: a disabled card, not a link. */}
          <div
            className="home-region-button home-region-button--upcoming"
            aria-disabled="true"
            title={localized(
              `${UPCOMING_GENERATION.name} · em breve (${UPCOMING_GENERATION.year})`,
              `${UPCOMING_GENERATION.name} · coming in ${UPCOMING_GENERATION.year}`,
            )}
          >
            <StarterDisplay
              sprites={UPCOMING_GENERATION.starters.map(({ sprite }) => sprite)}
              label={UPCOMING_GENERATION.name}
            />
            <h3>
              <span aria-hidden="true">???</span>
              <span className="sr-only">{localized('em breve', 'coming soon')}</span>
            </h3>
            <span className="home-region-code">
              #{String(NATIONAL_POKEDEX_SIZE + 1).padStart(4, '0')} — ???
            </span>
          </div>
          {SPECIAL_CATALOGS.map(({ path, label, sprites }) => (
            <Link key={path} to={path} state={FRESH_SEARCH_STATE} className="home-region-button">
              <StarterDisplay sprites={sprites} label={label} />
              <h3>{label}</h3>
              <span className="home-region-code">
                {localized('Formas especiais', 'Special forms')}
              </span>
              <ChevronRight className="home-region-arrow" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <section className="home-about" aria-labelledby="home-about">
          <h2 id="home-about">{localized('Sobre a AdibDex', 'About AdibDex')}</h2>
          <p>
            {localized(
              'A AdibDex é uma Pokédex brasileira, gratuita e sem login, feita para consulta rápida no celular e no computador. Cada Pokémon tem uma ficha com tipos, fraquezas, atributos, habilidades, ataques por jogo e linha evolutiva, e as listas podem ser filtradas por tipo, jogo, habilidade ou ataque.',
              'AdibDex is a free Brazilian Pokédex with no login, built for quick lookups on phones and computers. Every Pokémon has a page with types, weaknesses, stats, abilities, moves by game and evolution line, and the lists can be filtered by type, game, ability or move.',
            )}
          </p>
          <p>
            {localized(
              'Além da Pokédex, o site tem ferramentas próprias: o Team Builder analisa as fraquezas e a cobertura do seu time, os jogos diários testam o que você sabe de Pokémon e os guias explicam tipos, Nuzlocke, captura e as mecânicas de cada geração.',
              'Beyond the Pokédex, the site has tools of its own: the Team Builder analyzes your team’s weaknesses and coverage, the daily games test what you know about Pokémon and the guides explain types, Nuzlocke, catching and each generation’s mechanics.',
            )}
          </p>
        </section>
      </HomeSearch>
      <Changelog />
    </PokedexFrame>
  );
}
