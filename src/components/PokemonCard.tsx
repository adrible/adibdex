import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { PokemonBasic } from '@/lib/pokeapi';
import { getMatchingMoveGames } from '@/features/catalog/search';
import { NATIONAL_POKEDEX_SIZE, VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import { TypeBadge } from './TypeBadge';
import { localized } from '@/lib/language';
import { ImageUnavailable } from './ImageUnavailable';
import { pokemonName } from '@/lib/pokemon-name';

interface Props {
  pokemon: PokemonBasic & { baseId?: number };
  isShiny?: boolean;
  search?: string;
  game?: string;
  originPath?: string;
  /** Compare mode with four already picked: this card can't be added. */
  ariaDisabled?: boolean;
  listContext?: {
    ids: number[];
    currentIndex: number;
    game?: string;
  };
}

export const PokemonCard = React.memo(function PokemonCard({
  pokemon,
  isShiny = false,
  search = '',
  game = '',
  originPath,
  ariaDisabled,
  listContext,
}: Props) {
  const matchingMoves = useMemo(
    () => getMatchingMoveGames(pokemon, search, game),
    [pokemon, search, game],
  );
  const displayId = pokemon.baseId ?? (pokemon.id <= NATIONAL_POKEDEX_SIZE ? pokemon.id : null);

  // Every grid uses the light pixel sprites, for normal and shiny alike.
  const imageSrc = isShiny ? pokemon.spriteShiny : pokemon.sprite;
  const [failedSrc, setFailedSrc] = useState('');

  const displayName = useMemo(() => pokemonName(pokemon.name), [pokemon.name]);

  return (
    <Link
      to={`/pokemon/${pokemon.id}/`}
      state={
        originPath || isShiny
          ? {
              ...(originPath ? { origin: originPath, listContext } : {}),
              ...(isShiny ? { shiny: true } : {}),
            }
          : undefined
      }
      aria-disabled={ariaDisabled || undefined}
      className="catalog-pokemon-card group bg-card border border-border transition-colors hover:border-primary/40"
    >
      <div className="relative flex items-center justify-center h-36 w-full mb-3">
        <div className="absolute inset-0 rounded-lg bg-muted/50 opacity-0 group-hover:opacity-100 transition-opacity" />
        {imageSrc && failedSrc !== imageSrc ? (
          <img
            src={imageSrc}
            alt={displayName}
            className="h-32 w-32 object-contain relative z-10 transition-all duration-300 group-hover:scale-110"
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(imageSrc)}
          />
        ) : (
          <ImageUnavailable className="relative z-10 h-20 w-20" />
        )}
      </div>

      {displayId && <p className="text-code mb-2">#{String(displayId).padStart(4, '0')}</p>}

      <h3 className="catalog-card-name">{displayName}</h3>

      {matchingMoves.length > 0 && (
        <div
          className="mb-3 space-y-2"
          aria-label={localized(
            'Jogos em que aprende o ataque pesquisado',
            'Games where the searched move is learned',
          )}
        >
          {matchingMoves.map((move) => (
            <div key={move.name}>
              <p className="text-xs font-semibold capitalize mb-1">
                {move.name.replace(/-/g, ' ')}
              </p>
              <div className="flex flex-wrap gap-1">
                {move.games.map((game) => (
                  <span
                    key={game}
                    className="rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] leading-relaxed font-medium text-primary"
                  >
                    {VERSION_GROUP_NAMES[game] ?? game.replace(/-/g, ' ')}
                  </span>
                ))}
                {move.games.length === 0 && (
                  <span className="text-xs text-muted-foreground">
                    {localized('Jogos não informados.', 'Game data unavailable.')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="catalog-pokemon-types flex gap-1.5 flex-wrap">
        {pokemon.types.map((t) => (
          <TypeBadge key={t} type={t} />
        ))}
      </div>
    </Link>
  );
});
