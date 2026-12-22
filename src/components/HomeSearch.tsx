import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Search } from 'lucide-react';
import { fetchCatalog } from '@/lib/pokeapi/catalog';
import { createPokemonSearchRank } from '@/features/catalog/search';
import { PokemonCard } from '@/components/PokemonCard';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Input } from '@/components/ui/input';
import { InstallAppButton } from '@/components/InstallAppButton';
import { SearchClear } from '@/components/SearchClear';
import { readSessionJson, writeSessionJson } from '@/lib/session-storage';
import { localized } from '@/lib/language';

/** CSS shows 8, 12 or 15 of these depending on how many grid columns fit. */
export const HOME_SEARCH_LIMIT = 15;
const STORAGE_KEY = 'home-search-v1';

function initialSearch() {
  const value = readSessionJson(STORAGE_KEY);
  return typeof value === 'string' ? value.slice(0, 200) : '';
}

/** Home search: live results replace the region grid (children) while there is a query. */
export function HomeSearch({ children }: { children: ReactNode }) {
  const [search, setSearch] = useState(initialSearch);
  const inputRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(() => search.trim() !== '');
  const deferred = useDeferredValue(search);
  const term = deferred.trim();
  const query = useQuery({
    queryKey: ['catalog', 'all'],
    queryFn: ({ signal }) => fetchCatalog(signal),
    enabled: active,
    staleTime: 60 * 60_000,
  });

  useEffect(() => writeSessionJson(STORAGE_KEY, search), [search]);

  const results = useMemo(() => {
    if (!term || !query.data) return [];
    const rank = createPokemonSearchRank(term);
    return query.data
      .flatMap((pokemon) => {
        const value = rank(pokemon);
        return value === null ? [] : [{ pokemon, rank: value }];
      })
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          (a.pokemon.baseId ?? a.pokemon.id) - (b.pokemon.baseId ?? b.pokemon.id) ||
          a.pokemon.id - b.pokemon.id,
      )
      .map((item) => item.pokemon);
  }, [term, query.data]);
  const shown = useMemo(() => results.slice(0, HOME_SEARCH_LIMIT), [results]);
  const listIds = useMemo(() => shown.map((p) => p.id), [shown]);

  const onFocus = (event: FocusEvent<HTMLInputElement>) => {
    setActive(true);
    // Keep the field at the top on phones so the keyboard does not hide the first results.
    if (window.matchMedia('(max-width: 639px)').matches) {
      const target = event.currentTarget;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(
        () => target.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' }),
        250,
      );
    }
  };

  let content: ReactNode = children;
  if (term) {
    if (query.isError) {
      content = <QueryErrorState onRetry={() => void query.refetch()} />;
    } else if (!query.data) {
      content = (
        <p className="home-search-status" role="status">
          {localized('Carregando Pokémon…', 'Loading Pokémon…')}
        </p>
      );
    } else {
      content = (
        <>
          <div className="home-search-status" aria-live="polite">
            <h2>
              {results.length
                ? localized(
                    `${results.length} Pokémon para “${term}”`,
                    `${results.length} Pokémon for “${term}”`,
                  )
                : localized(`Nada encontrado para “${term}”`, `Nothing found for “${term}”`)}
            </h2>
            {results.length > 8 && (
              <Link to={`/national/?q=${encodeURIComponent(term)}`}>
                {localized('Ver todos na Pokédex Nacional', 'See all in the National Pokédex')}
                <ChevronRight aria-hidden="true" />
              </Link>
            )}
          </div>
          {results.length ? (
            <div className="catalog-grid home-search-results">
              {shown.map((pokemon, currentIndex) => (
                <div key={pokemon.id}>
                  <PokemonCard
                    pokemon={pokemon}
                    search={term}
                    originPath="/"
                    listContext={{ ids: listIds, currentIndex }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="home-search-empty">
              {localized(
                'Tente outro nome, número, tipo, habilidade ou ataque.',
                'Try another name, number, type, ability, or move.',
              )}
            </p>
          )}
        </>
      );
    }
  }

  return (
    <div className="home-search">
      <form className="home-search-form" role="search" onSubmit={(event) => event.preventDefault()}>
        <div className="home-search-top">
          <label htmlFor="home-search-input">
            {localized('Buscar na Pokédex', 'Search the Pokédex')}
          </label>
          <InstallAppButton />
        </div>
        <div className="catalog-search has-clear">
          <Search className="catalog-search-icon" aria-hidden="true" />
          <Input
            id="home-search-input"
            type="search"
            maxLength={200}
            enterKeyHint="search"
            autoComplete="off"
            placeholder={localized('Nome, ataque ou habilidade', 'Name, move, or ability')}
            aria-describedby="home-search-help"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onFocus={onFocus}
            className="pl-10"
            ref={inputRef}
          />
          <SearchClear value={search} onClear={() => setSearch('')} inputRef={inputRef} />
        </div>
        <p id="home-search-help" className="home-search-help">
          {localized(
            'Busque por nome, número, tipo, habilidade ou ataque (ataques a partir de 4 letras).',
            'Search by name, number, type, ability, or move (moves from 4 letters).',
          )}
        </p>
      </form>
      {content}
    </div>
  );
}
