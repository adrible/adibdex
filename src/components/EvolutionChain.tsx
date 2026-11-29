import { Fragment, useMemo, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GitBranch } from 'lucide-react';
import { fetchEvolutionChain } from '@/lib/pokeapi/evolution';
import { fetchCatalog } from '@/lib/pokeapi/catalog';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryErrorState } from '@/components/QueryErrorState';
import type { PokemonListContext } from '@/lib/navigation';
import { EvolutionCard } from './evolution/EvolutionCard';
import { EvolutionTransition } from './evolution/EvolutionTransition';
import { EvolutionBranchTree } from './evolution/EvolutionBranchTree';
import { buildEvolutionForest, hasEvolutionBranches } from '@/features/evolution/tree';
import './evolution/evolution.css';
import { localized } from '@/lib/language';

interface Props {
  pokemonId: number;
  /** Kept for callers; special forms now live in the Forms section. */
  speciesId?: number;
  isShiny?: boolean;
  origin?: string;
  listContext?: PokemonListContext;
}

export function EvolutionChainDisplay({ pokemonId, isShiny = false, origin, listContext }: Props) {
  const query = useQuery({
    queryKey: ['evolution-chain', pokemonId],
    queryFn: ({ signal }) => fetchEvolutionChain(pokemonId, signal),
    staleTime: 60 * 60_000,
  });
  const steps = query.data?.steps;
  const formsQuery = useQuery({
    queryKey: ['catalog', 'evolution'],
    queryFn: ({ signal }) => fetchCatalog(signal),
    enabled: Boolean(steps?.length),
    staleTime: 60 * 60_000,
  });
  const members = useMemo(
    () => new Map(steps?.flat().map((step) => [step.speciesId, step]) ?? []),
    [steps],
  );
  const byId = useMemo(
    () => new Map(formsQuery.data?.map((form) => [form.id, form]) ?? []),
    [formsQuery.data],
  );
  const navigation = { origin, listContext, shiny: isShiny };
  const forest = useMemo(() => buildEvolutionForest(steps ?? []), [steps]);
  const branched = hasEvolutionBranches(forest);

  return (
    <section className="evolution-panel" aria-labelledby="evolution-title">
      <div className="evolution-header">
        <div className="evolution-heading-icon">
          <GitBranch aria-hidden="true" className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 id="evolution-title" className="evolution-title">
            {localized('Linha Evolutiva', 'Evolution chain')}
          </h3>
        </div>
        {members.size > 0 && (
          <span className="evolution-count">
            <span className="evolution-count-number">{members.size}</span>
            <span>Pokémon</span>
          </span>
        )}
      </div>
      {query.isPending ? (
        <div
          className="evolution-loading"
          role="status"
          aria-label={localized('Carregando linha evolutiva', 'Loading evolution chain')}
        >
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <QueryErrorState
          title={localized(
            'Não foi possível carregar a linha evolutiva',
            'Could not load the evolution chain',
          )}
          onRetry={() => void query.refetch()}
        />
      ) : !steps?.length ? (
        <p className="evolution-note">
          {localized(
            'A PokeAPI não disponibilizou uma linha evolutiva para este Pokémon.',
            'The PokéAPI has no evolution chain for this Pokémon.',
          )}
        </p>
      ) : (
        <>
          {branched ? (
            <EvolutionBranchTree
              key={pokemonId}
              nodes={forest}
              pokemonId={pokemonId}
              isShiny={isShiny}
              navigation={navigation}
              byId={byId}
            />
          ) : (
            <div
              className={`evolution-stages ${members.size === 1 ? 'evolution-stages--single' : ''}`}
              style={
                {
                  '--evolution-columns': steps
                    .map(() => 'minmax(0, 1fr)')
                    .join(' minmax(100px, 0.65fr) '),
                } as CSSProperties
              }
            >
              {steps.map((stage, index) => (
                <Fragment key={index}>
                  {index > 0 && (
                    <EvolutionTransition
                      conditions={stage[0].conditions}
                      from={members.get(stage[0].parentId!)?.name}
                      to={stage[0].name}
                      horizontal
                    />
                  )}
                  <div className="evolution-stage">
                    <div className="evolution-stage-cards">
                      {stage.map((step) => (
                        <div key={step.id} className="evolution-node">
                          <EvolutionCard
                            id={step.id}
                            speciesId={step.speciesId}
                            name={step.name}
                            isShiny={isShiny}
                            selected={step.id === pokemonId}
                            navigation={navigation}
                            types={byId.get(step.id)?.types}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </Fragment>
              ))}
            </div>
          )}
          {members.size === 1 && (
            <p className="evolution-note">
              {localized(
                'Não há outras evoluções registradas para esta espécie.',
                'No other evolutions are recorded for this species.',
              )}
            </p>
          )}
          {members.size > 1 && (
            <p className="evolution-note">
              {localized(
                'O método atual aparece primeiro; os de outros jogos ficam em “Outras condições”.',
                'The current method comes first; methods from other games are under “Other conditions”.',
              )}
            </p>
          )}
        </>
      )}
    </section>
  );
}
