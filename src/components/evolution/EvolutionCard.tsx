import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { PokemonNavigationState } from '@/lib/navigation';
import { TypeBadge } from '@/components/TypeBadge';
import { TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import { localized } from '@/lib/language';
import { pokemonName } from '@/lib/pokemon-name';

interface Props {
  id: number;
  speciesId: number;
  name: string;
  isShiny: boolean;
  selected: boolean;
  navigation: PokemonNavigationState;
  types?: string[];
  /** Visible name when it differs from the Pokémon name (e.g. a translated form name). */
  label?: string;
}

function Artwork({ id, name, shiny }: { id: number; name: string; shiny: boolean }) {
  const [fallback, setFallback] = useState(0);
  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
  const sources = [
    ...new Set([
      `${base}other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`,
      `${base}other/official-artwork/${id}.png`,
    ]),
  ];
  if (fallback >= sources.length)
    return (
      <span className="text-xs text-muted-foreground">
        {localized('Imagem indisponível', 'Image unavailable')}
      </span>
    );
  return (
    <img
      src={sources[fallback]}
      alt={pokemonName(name)}
      loading="lazy"
      decoding="async"
      className="evolution-artwork"
      onError={() => setFallback((level) => level + 1)}
    />
  );
}

export function EvolutionCard({
  id,
  speciesId,
  name,
  isShiny,
  selected,
  navigation,
  types,
  label,
}: Props) {
  const primaryType = types?.find((type) => Object.hasOwn(TYPE_TRANSLATIONS, type)) ?? 'normal';
  const secondaryType =
    types?.find((type) => type !== primaryType && Object.hasOwn(TYPE_TRANSLATIONS, type)) ??
    primaryType;
  return (
    <Link
      to={`/pokemon/${id}/`}
      state={navigation}
      aria-current={selected ? 'page' : undefined}
      className={`evolution-card ${selected ? 'evolution-card--selected' : ''} ${isShiny ? 'evolution-card--shiny' : ''}`}
      style={
        {
          '--evo-type': `var(--type-${primaryType})`,
          '--evo-secondary': `var(--type-${secondaryType})`,
        } as CSSProperties
      }
    >
      <span className="evolution-artwork-wrap">
        <Artwork key={`${id}-${isShiny}`} id={id} name={name} shiny={isShiny} />
      </span>
      <span className="evolution-card-info">
        <span className="evolution-number">#{String(speciesId).padStart(4, '0')}</span>
        <span className="evolution-name">{label ?? pokemonName(name)}</span>
        {!!types?.length && (
          <span className="evolution-card-types">
            {types.map((type) => (
              <TypeBadge key={type} type={type} size="sm" />
            ))}
          </span>
        )}
        {selected && <span className="sr-only">{localized('Atual', 'Current')}</span>}
      </span>
    </Link>
  );
}
