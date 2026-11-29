import { useQuery } from '@tanstack/react-query';
import { LayoutGrid } from 'lucide-react';
import { fetchPokemonForms } from '@/lib/pokeapi';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryErrorState } from '@/components/QueryErrorState';
import { EvolutionCard } from '@/components/evolution/EvolutionCard';
import type { PokemonListContext } from '@/lib/navigation';
import type { PokemonBasic } from '@/lib/pokemon/types';
import { localized } from '@/lib/language';
import './evolution/evolution.css';

interface Props {
  pokemonId: number;
  speciesId: number;
  /** Mega, Primal and Gigantamax forms of this species from the catalog (current one excluded). */
  specialForms?: (PokemonBasic & { category: string })[];
  isShiny?: boolean;
  origin?: string;
  listContext?: PokemonListContext;
}

interface FormEntry {
  id: number;
  name: string;
  types: string[];
  formName?: string;
}

/** "Primal" only names Groudon and Kyogre; every other transformation is a Mega. */
function megaGroupLabel(forms: { name: string }[]) {
  return forms.length > 0 && forms.every((form) => form.name.includes('-primal'))
    ? 'Primal'
    : 'Mega';
}

/** Every form of the species in one place: variants, Mega/Primal and Gigantamax. */
export function PokemonForms({
  pokemonId,
  speciesId,
  specialForms = [],
  isShiny = false,
  origin,
  listContext,
}: Props) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pokemon-forms', pokemonId],
    queryFn: ({ signal }) => fetchPokemonForms(pokemonId, signal),
    staleTime: 1000 * 60 * 60,
  });
  const variants: FormEntry[] = data ?? [];
  const megas = specialForms.filter((form) => form.category === 'mega');
  const groups: { key: string; label: string; forms: FormEntry[] }[] = [
    {
      key: 'variants',
      label: localized('Regionais e variantes', 'Regional and variant forms'),
      forms: variants,
    },
    { key: 'mega', label: megaGroupLabel(megas), forms: megas },
    {
      key: 'gmax',
      label: 'Gigantamax',
      forms: specialForms.filter((form) => form.category === 'gmax'),
    },
  ].filter((group) => group.forms.length > 0);
  const total = groups.reduce((sum, group) => sum + group.forms.length, 0);
  const navigation = { origin, listContext, shiny: isShiny };

  return (
    <section className="evolution-panel forms-panel" aria-labelledby="forms-title">
      <div className="evolution-header">
        <div className="evolution-heading-icon">
          <LayoutGrid aria-hidden="true" className="h-5 w-5" />
        </div>
        <h3 id="forms-title" className="evolution-title">
          {localized('Formas', 'Forms')}
        </h3>
        {total > 0 && (
          <span className="evolution-count">
            <span className="evolution-count-number">{total}</span>
            <span>{total === 1 ? localized('forma', 'form') : localized('formas', 'forms')}</span>
          </span>
        )}
      </div>
      {groups.map((group) => (
        <section key={group.key} className="forms-group" aria-label={group.label}>
          <h4 className="forms-group-title">
            {group.label}
            <span>{group.forms.length}</span>
          </h4>
          <div className="forms-grid">
            {group.forms.map((form) => (
              <EvolutionCard
                key={form.id}
                id={form.id}
                speciesId={speciesId}
                name={form.name}
                isShiny={isShiny}
                selected={false}
                navigation={navigation}
                types={form.types}
                label={form.formName}
              />
            ))}
          </div>
        </section>
      ))}
      {isLoading && (
        <div
          className="forms-grid"
          role="status"
          aria-label={localized('Carregando formas', 'Loading forms')}
        >
          <Skeleton className="h-44 rounded-md" />
          <Skeleton className="h-44 rounded-md" />
        </div>
      )}
      {isError && (
        <QueryErrorState
          title={localized(
            'Não foi possível carregar as formas alternativas',
            'Could not load alternate forms',
          )}
          onRetry={() => void refetch()}
        />
      )}
    </section>
  );
}
