import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Lock, LockOpen, Shuffle, Users } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide } from '@/components/GameGuide';
import { PokemonCard } from '@/components/PokemonCard';
import { ActiveFilterChips, PokemonFilterButton } from '@/components/PokemonFilters';
import { QueryErrorState } from '@/components/QueryErrorState';
import { fetchCatalog } from '@/lib/pokeapi/catalog';
import { localized } from '@/lib/language';
import { readSessionJson, writeStorage } from '@/lib/session-storage';
import { HIDDEN_VERSION_GROUPS, VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import type { PokemonBasic } from '@/lib/pokemon/types';
import { applyFilters } from '@/features/catalog/filtering';
import { cloneFilters, filtersSchema, type FilterState } from '@/features/catalog/filter-state';
import { RANDOM_TEAM_SIZE, randomTeam, teamBuilderCode } from '@/features/games/randomizer';
import './teambuilder.css';
import './games.css';

const STORAGE_KEY = 'adibdex:randomizer';

interface Saved {
  filters: FilterState;
  team: number[];
  locked: number[];
}

/** The last team and filters, so coming back from a Pokémon page shows the same team. */
function readSaved(): Saved | null {
  const raw = readSessionJson(STORAGE_KEY) as Partial<Saved> | null;
  if (!raw || typeof raw !== 'object') return null;
  const ids = (value: unknown) =>
    Array.isArray(value) ? value.filter((id): id is number => Number.isInteger(id)) : [];
  const parsed = filtersSchema.safeParse(raw.filters ?? {});
  return {
    filters: cloneFilters(parsed.success ? parsed.data : undefined),
    team: ids(raw.team).slice(0, RANDOM_TEAM_SIZE),
    locked: ids(raw.locked),
  };
}

export default function RandomizerPage() {
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: ['catalog', 'national'],
    queryFn: async ({ signal }) =>
      (await fetchCatalog(signal)).filter(
        (p) => p.category === 'base' || p.category === 'regional',
      ),
    staleTime: 60 * 60_000,
  });
  const [saved] = useState(readSaved);
  const [filters, setFilters] = useState<FilterState>(() => saved?.filters ?? cloneFilters());
  const [team, setTeam] = useState<PokemonBasic[]>([]);
  const [locked, setLocked] = useState<Set<number>>(() => new Set(saved?.locked));
  const [opening, setOpening] = useState(false);

  const all = query.data;
  const pool = useMemo(() => (all ? applyFilters(all, filters) : []), [all, filters]);
  const gameOptions = useMemo(() => {
    const available = new Set<string>();
    for (const pokemon of all ?? [])
      for (const games of Object.values(pokemon.moveGames ?? {}))
        for (const game of games) available.add(game);
    return Object.entries(VERSION_GROUP_NAMES)
      .filter(([value]) => available.has(value) && !HIDDEN_VERSION_GROUPS.has(value))
      .map(([value, label]) => ({ value, label }));
  }, [all]);

  // First draw once the data arrives: the saved team when there is one, a new one otherwise.
  const started = useRef(false);
  useEffect(() => {
    if (!all || started.current) return;
    started.current = true;
    const byId = new Map(all.map((p) => [p.id, p]));
    const restored = (saved?.team ?? []).flatMap((id) => byId.get(id) ?? []);
    setTeam(restored.length ? restored : randomTeam(pool));
  }, [all, pool, saved]);

  useEffect(() => {
    writeStorage(
      STORAGE_KEY,
      JSON.stringify({
        filters,
        team: team.map((p) => p.id),
        locked: team.filter((p) => locked.has(p.id)).map((p) => p.id),
      }),
    );
  }, [filters, team, locked]);

  const shuffle = (from = pool) => setTeam((current) => randomTeam(from, current, locked));
  const changeFilters = (next: FilterState) => {
    setFilters(next);
    // New criteria draw a new team right away (locked Pokémon stay).
    if (all) shuffle(applyFilters(all, next));
  };
  const toggleLock = (id: number) =>
    setLocked((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const openInTeamBuilder = async () => {
    setOpening(true);
    try {
      navigate(`/teambuilder/${await teamBuilderCode(team)}/`);
    } finally {
      setOpening(false);
    }
  };

  const lockedCount = team.filter((p) => locked.has(p.id)).length;

  return (
    <PokedexFrame>
      <div className="tb-page gm-page rd-page">
        <div className="tb-top">
          <Link
            to="/"
            className="tb-button tb-back"
            aria-label={localized('Início', 'Home')}
            title={localized('Início', 'Home')}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h2>Randomizer</h2>
        </div>
        <p className="tb-note">
          {localized(
            'Sorteie um time de 6 Pokémon: sem critério nenhum ou com os mesmos filtros da Pokédex (tipo, região, jogo, estágio, lendários e mais). Trave os que você quer manter e sorteie de novo o resto.',
            'Draw a random team of 6 Pokémon: with no criteria at all or with the same filters as the Pokédex (type, region, game, stage, legendaries and more). Lock the ones you want to keep and redraw the rest.',
          )}
        </p>

        <div className="rd-toolbar">
          <PokemonFilterButton
            filters={filters}
            onChange={changeFilters}
            gameOptions={gameOptions}
            showSort={false}
          />
          <button
            type="button"
            className="tb-button rd-shuffle"
            onClick={() => shuffle()}
            disabled={!all || !pool.length || lockedCount === RANDOM_TEAM_SIZE}
          >
            <Shuffle aria-hidden="true" />
            {localized('Randomizar', 'Randomize')}
          </button>
          <button
            type="button"
            className="tb-button"
            onClick={() => void openInTeamBuilder()}
            disabled={!team.length || opening}
          >
            <Users aria-hidden="true" />
            {localized('Abrir no Team Builder', 'Open in Team Builder')}
          </button>
        </div>
        <ActiveFilterChips filters={filters} onChange={changeFilters} />

        {query.isError ? (
          <QueryErrorState onRetry={() => void query.refetch()} />
        ) : !all ? (
          <p className="tb-note" aria-busy="true">
            {localized('Carregando…', 'Loading…')}
          </p>
        ) : (
          <>
            <p className="rd-count" role="status">
              {pool.length === 0
                ? localized(
                    'Nenhum Pokémon cumpre esses filtros. Tire algum para sortear.',
                    'No Pokémon fits these filters. Remove one to draw a team.',
                  )
                : pool.length < RANDOM_TEAM_SIZE
                  ? localized(
                      `Só ${pool.length} Pokémon cumprem esses filtros: o time fica menor.`,
                      `Only ${pool.length} Pokémon fit these filters: the team is smaller.`,
                    )
                  : localized(
                      `Sorteado entre ${pool.length.toLocaleString('pt-BR')} Pokémon.`,
                      `Drawn from ${pool.length.toLocaleString('en-US')} Pokémon.`,
                    )}
            </p>
            <ol className="rd-team" aria-label={localized('Time sorteado', 'Random team')}>
              {team.map((pokemon) => {
                const isLocked = locked.has(pokemon.id);
                const name = pokemon.name.replace(/-/g, ' ');
                return (
                  <li key={pokemon.id} className={isLocked ? 'is-locked' : undefined}>
                    <PokemonCard pokemon={pokemon} originPath="/jogos/randomizer/" />
                    <button
                      type="button"
                      className={`tb-button rd-lock${isLocked ? ' is-active' : ''}`}
                      aria-pressed={isLocked}
                      aria-label={
                        isLocked
                          ? localized(`Destravar ${name}`, `Unlock ${name}`)
                          : localized(`Travar ${name}`, `Lock ${name}`)
                      }
                      onClick={() => toggleLock(pokemon.id)}
                    >
                      {isLocked ? <Lock aria-hidden="true" /> : <LockOpen aria-hidden="true" />}
                      {isLocked ? localized('Travado', 'Locked') : localized('Travar', 'Lock')}
                    </button>
                  </li>
                );
              })}
            </ol>
          </>
        )}
        <GameGuide id="randomizer" />
      </div>
    </PokedexFrame>
  );
}
