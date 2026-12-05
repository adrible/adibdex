import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type SetStateAction,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HIDDEN_VERSION_GROUPS, VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import type { PokemonBasic } from '@/lib/pokemon/types';
import { writeSessionJson } from '@/lib/session-storage';
import { applyFilters } from './filtering';
import { createPokemonSearch } from './search';
import type { FilterState } from './filter-state';
import { loadCatalogView, viewStateKey, type CatalogViewState } from './view-state';

export const PAGE_SIZE = 50;
/** How long the saved scroll must hold before the catalog stops re-applying it. */
const RESTORE_SETTLE_MS = 250;
/** Upper bound for re-applying the saved scroll while the list lays out. */
const RESTORE_MAX_MS = 1500;

/** Router state for links that open a catalog with an empty search. */
export const FRESH_SEARCH_STATE = { freshSearch: true } as const;

function isFreshSearchState(value: unknown) {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { freshSearch?: unknown }).freshSearch === true
  );
}
const EMPTY: PokemonBasic[] = [];

/** Call from a component keyed by its catalog scope, so route changes reinitialize state. */
export function useCatalogView(
  key: string,
  data: PokemonBasic[] | undefined,
  ready: boolean,
  showSpecial = true,
  showRegion = true,
) {
  // Entering from the home grid starts a new search; filters and shiny are preferences and stay.
  // Coming back from a record keeps everything, search included.
  const location = useLocation();
  const navigate = useNavigate();
  const freshSearch = isFreshSearchState(location.state);
  const [state, setState] = useState(() => {
    const saved = loadCatalogView(key);
    return freshSearch ? { ...saved, search: '', page: 0, scrollY: 0 } : saved;
  });
  useEffect(() => {
    if (!freshSearch) return;
    // Drop the flag so going back to this history entry later restores the list as left.
    const rest = Object.fromEntries(
      Object.entries(location.state as Record<string, unknown>).filter(
        ([field]) => field !== 'freshSearch',
      ),
    );
    navigate(
      { pathname: location.pathname, search: location.search, hash: location.hash },
      { replace: true, state: Object.keys(rest).length ? rest : null },
    );
  }, [freshSearch, location, navigate]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const scrollRef = useRef(state.scrollY);
  const restoredRef = useRef(false);
  const storageKey = viewStateKey(key);

  const setField = useCallback(
    <K extends keyof CatalogViewState>(
      field: K,
      update: SetStateAction<CatalogViewState[K]>,
      reset = false,
    ) => {
      setState((previous) => ({
        ...previous,
        ...(reset ? { page: 0 } : {}),
        [field]: typeof update === 'function' ? update(previous[field]) : update,
      }));
    },
    [],
  );
  const setPage = useCallback((page: SetStateAction<number>) => setField('page', page), [setField]);
  const setFilters = useCallback(
    (filters: FilterState) => setField('filters', filters, true),
    [setField],
  );
  const setSearch = useCallback((search: string) => setField('search', search, true), [setField]);
  const setIsShiny = useCallback(
    (shiny: SetStateAction<boolean>) => setField('isShiny', shiny),
    [setField],
  );
  const setShowAll = useCallback((all: boolean) => setField('showAll', all, true), [setField]);

  useEffect(() => {
    writeSessionJson(storageKey, { ...state, scrollY: scrollRef.current });
  }, [state, storageKey]);

  const resultsSearch = useDeferredValue(state.search);
  const filtered = useMemo(() => {
    const source = (data ?? EMPTY).filter(createPokemonSearch(resultsSearch, state.filters.game));
    return applyFilters(source, {
      ...state.filters,
      ...(!showSpecial ? { hasMega: null, hasGmax: null } : {}),
      ...(!showRegion ? { regions: [] } : {}),
    });
  }, [data, state.filters, resultsSearch, showSpecial, showRegion]);
  const gameOptions = useMemo(() => {
    const available = new Set<string>();
    for (const pokemon of data ?? EMPTY) {
      for (const games of Object.values(pokemon.moveGames ?? {})) {
        for (const game of games) available.add(game);
      }
    }
    return Object.entries(VERSION_GROUP_NAMES)
      .filter(([value]) => available.has(value) && !HIDDEN_VERSION_GROUPS.has(value))
      .map(([value, label]) => ({ value, label }));
  }, [data]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Never clamp restored pagination against the temporary empty loading state.
  useEffect(() => {
    if (ready && state.page >= totalPages) setPage(totalPages - 1);
  }, [ready, state.page, totalPages, setPage]);

  // The catalog restores its own scroll; the browser's automatic restoration (Safari's above all)
  // can run late, against a shorter page, and undo it.
  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  useEffect(() => {
    if (!ready || restoredRef.current) return;
    const target = scrollRef.current;
    const started = performance.now();
    let frame = 0;
    let settledSince: number | null = null;
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    const finish = () => {
      cancelAnimationFrame(frame);
      for (const name of events) window.removeEventListener(name, finish);
      restoredRef.current = true;
      scrollRef.current = window.scrollY;
    };
    // Keep applying the saved position while the grid lays out, then hand control to the user.
    const step = () => {
      window.scrollTo(0, target);
      const now = performance.now();
      if (Math.abs(window.scrollY - target) <= 1) settledSince ??= now;
      else settledSince = null;
      if (
        (settledSince !== null && now - settledSince >= RESTORE_SETTLE_MS) ||
        now - started >= RESTORE_MAX_MS
      ) {
        finish();
        return;
      }
      frame = requestAnimationFrame(step);
    };
    for (const name of events) window.addEventListener(name, finish, { passive: true });
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      for (const name of events) window.removeEventListener(name, finish);
    };
  }, [ready]);

  // A layout effect, so leaving the list (a tap on a card) saves the scroll before the list's DOM is
  // removed, even when the last scroll event has not been dispatched yet.
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const persist = () => {
      if (restoredRef.current) scrollRef.current = window.scrollY;
      writeSessionJson(storageKey, { ...stateRef.current, scrollY: scrollRef.current });
    };
    const onScroll = () => {
      if (!restoredRef.current) return;
      scrollRef.current = window.scrollY;
      clearTimeout(timer);
      timer = setTimeout(persist, 200);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', persist);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', persist);
      persist();
    };
  }, [storageKey]);

  const page = ready ? Math.min(state.page, totalPages - 1) : state.page;
  const displayed = useMemo(
    () => (state.showAll ? filtered : filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)),
    [filtered, page, state.showAll],
  );
  const visibleIds = useMemo(() => filtered.map((p) => p.id), [filtered]);
  return {
    ...state,
    gameOptions,
    resultsSearch,
    page,
    setPage,
    setFilters,
    setSearch,
    setIsShiny,
    setShowAll,
    filtered,
    displayed,
    visibleIds,
    totalPages,
  };
}
