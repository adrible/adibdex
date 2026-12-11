import { useMemo, useState } from 'react';
import { Scale } from 'lucide-react';
import { CompareCheck, CompareTray } from '@/components/compare/CompareTray';
import { CompareSheet } from '@/components/compare/CompareSheet';
import { COMPARE_LIMIT, useCompareSelection } from '@/features/catalog/compare';
import { useLocation, useNavigate } from 'react-router-dom';
import { ActiveFilterChips } from '@/components/PokemonFilters';
import { PokemonCard } from '@/components/PokemonCard';
import { QueryErrorState } from '@/components/QueryErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import type { useCatalogView } from '@/features/catalog/use-catalog-view';
import { CatalogToolbar } from './CatalogToolbar';
import { CatalogPagination } from './CatalogPagination';
import { localized } from '@/lib/language';

interface Props {
  view: ReturnType<typeof useCatalogView>;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  showRegionFilter?: boolean;
  showSpecialFormFilters?: boolean;
  allowShowAll?: boolean;
  suggestions?: boolean;
}

export function CatalogBrowser({
  view,
  loading,
  error,
  onRetry,
  allowShowAll = false,
  suggestions = false,
  showRegionFilter = true,
  showSpecialFormFilters = true,
}: Props) {
  const location = useLocation(),
    navigate = useNavigate();
  const listContexts = useMemo(
    () =>
      new Map(
        view.visibleIds.map((id, currentIndex) => [
          id,
          { ids: view.visibleIds, currentIndex, game: view.filters.game },
        ]),
      ),
    [view.visibleIds, view.filters.game],
  );
  const compare = useCompareSelection();
  const [picking, setPicking] = useState(compare.picked.length > 0);
  const [compareOpen, setCompareOpen] = useState(false);
  const filterOptions = { showRegionFilter, showSpecialFormFilters };
  const pagination = !view.showAll && (
    <CatalogPagination page={view.page} totalPages={view.totalPages} onChange={view.setPage} />
  );
  return (
    <>
      <CatalogToolbar
        view={view}
        {...filterOptions}
        onSuggestion={
          suggestions
            ? (id) =>
                navigate(`/pokemon/${id}/`, {
                  state: {
                    origin: location.pathname,
                    listContext: listContexts.get(id),
                    shiny: view.isShiny,
                  },
                })
            : undefined
        }
      >
        <Button
          variant="outline"
          size="sm"
          aria-pressed={picking}
          onClick={() => {
            if (picking) compare.clear();
            setPicking(!picking);
          }}
          className={`gap-1 ${picking ? 'catalog-view-active' : ''}`}
        >
          <Scale className="h-3.5 w-3.5" />
          {localized('Comparar', 'Compare')}
        </Button>
        {allowShowAll && (
          <>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={!view.showAll}
              onClick={() => view.setShowAll(false)}
              className={!view.showAll ? 'catalog-view-active' : ''}
            >
              {localized('Paginado', 'Paged')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={view.showAll}
              onClick={() => view.setShowAll(true)}
              className={view.showAll ? 'catalog-view-active' : ''}
            >
              {localized('Todos', 'All')}
            </Button>
          </>
        )}
      </CatalogToolbar>
      <ActiveFilterChips filters={view.filters} onChange={view.setFilters} {...filterOptions} />
      {error ? (
        <QueryErrorState onRetry={onRetry} />
      ) : loading ? (
        <div
          className="catalog-grid"
          role="status"
          aria-label={localized('Carregando Pokémon', 'Loading Pokémon')}
        >
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} className="catalog-skeleton-card">
              <Skeleton className="h-36 w-full rounded-lg mb-3" />
              <Skeleton className="h-3 w-12 mb-2" />
              <Skeleton className="h-5 w-24 mb-2" />
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {allowShowAll && pagination}
          <div className={`catalog-grid ${picking ? 'compare-picking' : ''}`}>
            {view.displayed.length === 0 && (
              <p className="catalog-empty" role="status">
                {localized('Nenhum Pokémon encontrado.', 'No Pokémon found.')}
              </p>
            )}
            {view.displayed.map((p) => {
              const selected = picking && compare.picked.some((c) => c.id === p.id);
              const blocked = picking && !selected && compare.picked.length >= COMPARE_LIMIT;
              return (
                // With every Pokémon on one page, cards off screen skip rendering. "auto" makes the
                // browser remember each card's real height, so the page doesn't grow or jump.
                <div
                  key={p.id}
                  className={`compare-item relative ${selected ? 'is-selected' : ''} ${
                    blocked ? 'is-blocked' : ''
                  }`}
                  onClickCapture={
                    picking
                      ? (event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          if (!blocked) compare.toggle(p);
                        }
                      : undefined
                  }
                  style={
                    view.showAll
                      ? { contentVisibility: 'auto', containIntrinsicSize: 'auto 220px' }
                      : undefined
                  }
                >
                  {picking && !blocked && <CompareCheck selected={selected} />}
                  <PokemonCard
                    pokemon={p}
                    search={view.resultsSearch}
                    game={view.filters.game}
                    isShiny={view.isShiny}
                    originPath={location.pathname}
                    listContext={listContexts.get(p.id)}
                    ariaDisabled={blocked}
                  />
                </div>
              );
            })}
          </div>
          {pagination}
        </>
      )}
      {picking && (
        <>
          <div className="compare-tray-spacer" aria-hidden="true" />
          <CompareTray
            picked={compare.picked}
            isShiny={view.isShiny}
            onRemove={compare.remove}
            onOpen={() => setCompareOpen(true)}
          />
        </>
      )}
      <CompareSheet
        picked={compare.picked}
        isShiny={view.isShiny}
        open={compareOpen && compare.picked.length >= 2}
        onOpenChange={setCompareOpen}
      />
    </>
  );
}
