import { Link, useParams } from 'react-router-dom';
import { GENERATIONS, UPCOMING_GENERATION } from '@/lib/pokeapi';
import { PokemonGrid } from '@/components/PokemonGrid';
import { CatalogPageShell } from '@/components/catalog/CatalogPageShell';
import { Button } from '@/components/ui/button';
import { localized } from '@/lib/language';

function UpcomingGenerationPage() {
  const { name, games, platform, year } = UPCOMING_GENERATION;
  return (
    <CatalogPageShell
      title={name}
      subtitle={`${games} · ${localized(`Em breve, em ${year}`, `Coming in ${year}`)}`}
    >
      <div className="catalog-upcoming">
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
