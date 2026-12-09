import { Link, useParams } from 'react-router-dom';
import { GENERATIONS, UPCOMING_GENERATION } from '@/lib/pokeapi';
import { PokemonGrid } from '@/components/PokemonGrid';
import { CatalogPageShell } from '@/components/catalog/CatalogPageShell';
import { Button } from '@/components/ui/button';
import { TypeBadge } from '@/components/TypeBadge';
import { localized } from '@/lib/language';

function UpcomingGenerationPage() {
  const { name, games, platform, year, starters } = UPCOMING_GENERATION;
  return (
    <CatalogPageShell
      title={name}
      subtitle={`${games} · ${localized(`Em breve, em ${year}`, `Coming in ${year}`)}`}
    >
      {/* Not links: these Pokémon have no page until the games and the official data are out. */}
      <ul
        className="catalog-upcoming-grid"
        aria-label={localized('Iniciais anunciados', 'Announced starters')}
      >
        {starters.map((starter) => (
          <li key={starter.name} className="catalog-pokemon-card border border-border bg-card">
            <div className="mb-3 flex h-36 w-full items-center justify-center">
              <img src={starter.sprite} alt={starter.name} className="h-32 w-32 object-contain" />
            </div>
            <p className="text-code mb-2">
              #{starter.estimatedId}
              <span className="sr-only">{localized(' (estimado)', ' (estimated)')}</span>
              <span aria-hidden="true">?</span>
            </p>
            <h3 className="catalog-card-name">{starter.name}</h3>
            <div className="catalog-pokemon-types flex flex-wrap gap-1.5">
              <TypeBadge type={starter.type} />
            </div>
          </li>
        ))}
      </ul>
      <div className="catalog-upcoming">
        <p className="text-xs">
          {localized(
            'Números estimados e sprites feitos pela AdibDex, até saírem os dados oficiais.',
            'Estimated numbers and sprites made by AdibDex, until the official data is out.',
          )}
        </p>
        <p>
          {localized(
            `A Geração 10 chega com ${games}, previstos para ${year} no ${platform}. Os novos Pokémon entram aqui e na Pokédex Nacional quando os jogos forem lançados.`,
            `Generation 10 arrives with ${games}, planned for ${year} on ${platform}. The new Pokémon will be added here and to the National Pokédex once the games are out.`,
          )}
        </p>
        <Button variant="outline" asChild>
          <Link to="/national/">
            {localized('Ver a Pokédex Nacional', 'See the National Pokédex')}
          </Link>
        </Button>
      </div>
    </CatalogPageShell>
  );
}

export default function GenerationPage() {
  const { id } = useParams();
  if (Number(id) === UPCOMING_GENERATION.id) return <UpcomingGenerationPage />;
  const generation = GENERATIONS.find((g) => g.id === Number(id));
  if (!generation)
    return (
      <CatalogPageShell
        title={localized('Região não encontrada', 'Region not found')}
        subtitle={localized(
          'Escolha uma região na página inicial.',
          'Choose a region from the home page.',
        )}
      >
        <p className="catalog-empty">{localized('Região não encontrada.', 'Region not found.')}</p>
      </CatalogPageShell>
    );
  return (
    <CatalogPageShell
      title={generation.region}
      subtitle={`${localized('Região de', 'Region:')} ${generation.region} · #${generation.pokemonRange[0]}–#${generation.pokemonRange[1]}`}
      backToTop
    >
      <PokemonGrid key={generation.id} generation={generation} />
    </CatalogPageShell>
  );
}
