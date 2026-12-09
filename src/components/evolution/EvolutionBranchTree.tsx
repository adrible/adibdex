import { ArrowRight, GitBranch } from 'lucide-react';
import type { EvolutionNode } from '@/features/evolution/tree';
import type { PokemonNavigationState } from '@/lib/navigation';
import type { PokemonBasic } from '@/lib/pokemon/types';
import { EvolutionCard } from './EvolutionCard';
import { EvolutionTransition } from './EvolutionTransition';
import { localized } from '@/lib/language';
import { pokemonName } from '@/lib/pokemon-name';

interface Props {
  nodes: EvolutionNode[];
  pokemonId: number;
  isShiny: boolean;
  navigation: PokemonNavigationState;
  byId: ReadonlyMap<number, PokemonBasic>;
}

export function EvolutionBranchTree({ nodes, ...context }: Props) {
  return (
    <div className="evolution-tree" data-layout="branched">
      {nodes.map((node) => (
        <Branch key={node.step.id} node={node} {...context} />
      ))}
    </div>
  );
}

function Branch({
  node,
  parentName,
  ...context
}: Omit<Props, 'nodes'> & { node: EvolutionNode; parentName?: string }) {
  const { step, children } = node;
  const split = children.length > 1;
  const childBranches = children.length > 0 && (
    <div className="evolution-tree-branches">
      {split && (
        <div className="evolution-tree-connector">
          <GitBranch className="h-4 w-4" aria-hidden="true" />
          <p>
            {children.length} {localized('evoluções possíveis de', 'possible evolutions from')}{' '}
            <span className="capitalize">{pokemonName(step.name)}</span>
          </p>
        </div>
      )}
      <div
        className={`evolution-tree-children ${split ? 'evolution-tree-children--split' : ''} ${children.length > 3 ? 'evolution-tree-children--many' : ''}`}
        role="group"
        aria-label={`${localized('Evoluções de', 'Evolutions from')} ${pokemonName(step.name)}`}
      >
        {children.map((child) => (
          <Branch key={child.step.id} node={child} parentName={step.name} {...context} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="evolution-tree-node" data-species-id={step.speciesId}>
      {parentName ? (
        <article
          className={`evolution-outcome ${children.length ? 'evolution-outcome--continued' : ''}`}
          aria-label={`${localized('Evolução de', 'Evolution from')} ${pokemonName(parentName)} ${localized('para', 'to')} ${pokemonName(step.name)}`}
        >
          <h5 className="evolution-outcome-heading">
            <span className="capitalize">{pokemonName(parentName)}</span>
            <ArrowRight aria-hidden="true" />
            <span className="capitalize">{pokemonName(step.name)}</span>
          </h5>
          <EvolutionTransition
            conditions={step.conditions}
            from={parentName}
            to={step.name}
            showSource={false}
          />
          <div className="evolution-tree-member evolution-tree-member--compact">
            <EvolutionCard
              id={step.id}
              speciesId={step.speciesId}
              name={step.name}
              isShiny={context.isShiny}
              selected={step.id === context.pokemonId}
              navigation={context.navigation}
              types={context.byId.get(step.id)?.types}
            />
          </div>
          {childBranches}
        </article>
      ) : (
        <div className="evolution-tree-member">
          <EvolutionCard
            id={step.id}
            speciesId={step.speciesId}
            name={step.name}
            isShiny={context.isShiny}
            selected={step.id === context.pokemonId}
            navigation={context.navigation}
            types={context.byId.get(step.id)?.types}
          />
        </div>
      )}
      {!parentName && childBranches}
    </div>
  );
}
