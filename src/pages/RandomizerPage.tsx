import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Dices, Eraser, Lock, LockOpen, Shuffle, Users } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { TypeBadge } from '@/components/TypeBadge';
import { Ball } from '@/components/games/BallTeam';
import { ActiveFilterChips, PokemonFilterButton } from '@/components/PokemonFilters';
import { QueryErrorState } from '@/components/QueryErrorState';
import { fetchCatalog } from '@/lib/pokeapi/catalog';
import { localized } from '@/lib/language';
import { readSessionJson, writeStorage } from '@/lib/session-storage';
import { HIDDEN_VERSION_GROUPS, VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import type { PokemonBasic } from '@/lib/pokemon/types';
import { applyFilters } from '@/features/catalog/filtering';
import { useGameDex } from '@/features/teambuilder/data';
import { cloneFilters, filtersSchema, type FilterState } from '@/features/catalog/filter-state';
import {
  RANDOM_TEAM_SIZE,
  drawSlots,
  emptySlots,
  poolInGame,
  teamBuilderCode,
  type Slots,
} from '@/features/games/randomizer';
import './teambuilder.css';
import './games.css';
import { pokemonName } from '@/lib/pokemon-name';

const STORAGE_KEY = 'adibdex:randomizer';

interface Saved {
  filters: FilterState;
  /** Pokémon ID in each slot (0 = empty). */
  slots: number[];
  /** Locked slot numbers. */
  locked: number[];
}

/** The last team and rules, so coming back from a Pokémon page shows the same team. */
function readSaved(): Saved | null {
  const raw = readSessionJson(STORAGE_KEY) as Partial<Saved> | null;
  if (!raw || typeof raw !== 'object') return null;
  const ids = (value: unknown) =>
    Array.isArray(value) ? value.filter((id): id is number => Number.isInteger(id)) : [];
  const parsed = filtersSchema.safeParse(raw.filters ?? {});
  return {
    filters: cloneFilters(parsed.success ? parsed.data : undefined),
    slots: ids(raw.slots).slice(0, RANDOM_TEAM_SIZE),
    locked: ids(raw.locked).filter((i) => i >= 0 && i < RANDOM_TEAM_SIZE),
  };
}

const displayName = (pokemon: PokemonBasic) => pokemonName(pokemon.name);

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
  const [slots, setSlots] = useState<Slots<PokemonBasic>>(emptySlots);
  const [locked, setLocked] = useState<Set<number>>(() => new Set(saved?.locked));
  const [opening, setOpening] = useState(false);

  const all = query.data;
  // With a game, the pool is what the Team Builder accepts there, so the team opens whole.
  const game = useGameDex(filters.game);
  const waitingGame = !!filters.game && !game.dex;
  const pool = useMemo(() => {
    if (!all) return [];
    const filtered = applyFilters(all, filters);
    if (!filters.game) return filtered;
    return game.dex ? poolInGame(filtered, game.dex) : [];
  }, [all, filters, game.dex]);
  const gameOptions = useMemo(() => {
    const available = new Set<string>();
    for (const pokemon of all ?? [])
      for (const games of Object.values(pokemon.moveGames ?? {}))
        for (const game of games) available.add(game);
    return Object.entries(VERSION_GROUP_NAMES)
      .filter(([value]) => available.has(value) && !HIDDEN_VERSION_GROUPS.has(value))
      .map(([value, label]) => ({ value, label }));
  }, [all]);

  // The saved team comes back once the data arrives; nothing is drawn until asked.
  useEffect(() => {
    if (!all || !saved?.slots.length) return;
    const byId = new Map(all.map((p) => [p.id, p]));
    setSlots(emptySlots<PokemonBasic>().map((_, i) => byId.get(saved.slots[i]) ?? null));
  }, [all, saved]);

  useEffect(() => {
    writeStorage(
      STORAGE_KEY,
      JSON.stringify({
        filters,
        slots: slots.map((p) => p?.id ?? 0),
        locked: [...locked],
      }),
    );
  }, [filters, slots, locked]);

  const team = slots.filter((p): p is PokemonBasic => p !== null);
  // A team drawn under other rules may not fit the game now chosen: then it opens for any game.
  const fitsGame = !!game.dex && poolInGame(team, game.dex).length === team.length;
  const openGame = fitsGame ? filters.game : '';
  const open = slots.flatMap((_, i) => (locked.has(i) ? [] : [i]));
  const nextEmpty = slots.findIndex((p, i) => !p && !locked.has(i));
  const draw = (targets: number[]) => setSlots((current) => drawSlots(pool, current, targets));
  const toggleLock = (i: number) =>
    setLocked((current) => {
      const next = new Set(current);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  const clear = () => setSlots((current) => current.map((p, i) => (locked.has(i) ? p : null)));
  const openInTeamBuilder = async () => {
    setOpening(true);
    try {
      const code = await teamBuilderCode(team, openGame, game.dex);
      // The builder fills in natures and moves for the game, since the link has species only.
      navigate(`/teambuilder/${code}/`, { state: { fill: true } });
    } finally {
      setOpening(false);
    }
  };
  const canDraw = !!all && pool.length > 0;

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
            'Sorteie um time de 6 Pokémon: sem critério nenhum ou com os mesmos filtros da Pokédex (tipo, região, jogo, estágio, lendários e mais). Sorteie o time inteiro ou um de cada vez, trocando as regras entre um e outro, e trave quem você quer manter.',
            'Draw a random team of 6 Pokémon: with no criteria at all or with the same filters as the Pokédex (type, region, game, stage, legendaries and more). Draw the whole team or one at a time, changing the rules in between, and lock the ones you want to keep.',
          )}{' '}
          <GuideLink id="randomizer" />
        </p>

        <div className="rd-rules">
          <PokemonFilterButton
            filters={filters}
            onChange={setFilters}
            gameOptions={gameOptions}
            showSort={false}
          />
          <ActiveFilterChips filters={filters} onChange={setFilters} />
        </div>

        {query.isError || game.isError ? (
          <QueryErrorState
            onRetry={() => {
              void query.refetch();
              game.refetch();
            }}
          />
        ) : !all || waitingGame ? (
          <p className="tb-note" aria-busy="true">
            {localized('Carregando…', 'Loading…')}
          </p>
        ) : (
          <>
            <p className="rd-count" role="status">
              {pool.length === 0
                ? localized(
                    'Nenhum Pokémon cumpre essas regras. Tire algum filtro para sortear.',
                    'No Pokémon fits these rules. Remove a filter to draw.',
                  )
                : localized(
                    `${pool.length.toLocaleString('pt-BR')} Pokémon cumprem as regras.`,
                    `${pool.length.toLocaleString('en-US')} Pokémon fit the rules.`,
                  )}
            </p>
            <div className="rd-actions">
              <button
                type="button"
                className="tb-button rd-main"
                onClick={() => draw(open)}
                disabled={!canDraw || !open.length}
              >
                <Shuffle aria-hidden="true" />
                {localized('Randomizar', 'Randomize')}
              </button>
              <button
                type="button"
                className="tb-button"
                onClick={() => draw([nextEmpty])}
                disabled={!canDraw || nextEmpty === -1}
              >
                <Dices aria-hidden="true" />
                {localized('Randomizar um', 'Randomize one')}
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
              <button
                type="button"
                className="tb-button tb-button--quiet"
                onClick={clear}
                disabled={!slots.some((p, i) => p && !locked.has(i))}
              >
                <Eraser aria-hidden="true" />
                {localized('Limpar', 'Clear')}
              </button>
            </div>
            {filters.game && game.dex && team.length > 0 && !fitsGame && (
              <p className="rd-count">
                {localized(
                  `Nem todo o time existe em ${VERSION_GROUP_NAMES[filters.game]}: o Team Builder abre para qualquer jogo.`,
                  `Not the whole team exists in ${VERSION_GROUP_NAMES[filters.game]}: the Team Builder opens for any game.`,
                )}
              </p>
            )}

            <ol
              className="gm-ball-team rd-team"
              aria-label={localized('Time sorteado', 'Random team')}
            >
              {slots.map((pokemon, i) => {
                const isLocked = locked.has(i);
                const name = pokemon ? displayName(pokemon) : '';
                return (
                  <li
                    key={pokemon ? pokemon.id : `empty-${i}`}
                    className={`${pokemon ? 'is-filled' : ''}${isLocked ? ' is-locked' : ''}`}
                  >
                    {pokemon ? (
                      <Link
                        to={`/pokemon/${pokemon.id}/`}
                        className="gm-ball-slot"
                        state={{ origin: '/jogos/randomizer/' }}
                        aria-label={name}
                      >
                        <Ball faded={false} />
                        <img src={pokemon.sprite} alt="" />
                      </Link>
                    ) : (
                      <span className="gm-ball-slot">
                        <Ball faded />
                        <span className="gm-ball-number" aria-hidden="true">
                          {i + 1}
                        </span>
                      </span>
                    )}
                    {pokemon && (
                      <>
                        <span className="gm-ball-name">{name}</span>
                        <span className="rd-types">
                          {pokemon.types.map((type) => (
                            <TypeBadge key={type} type={type} />
                          ))}
                        </span>
                      </>
                    )}
                    <span className="rd-slot-actions">
                      <button
                        type="button"
                        className="tb-icon-button"
                        onClick={() => draw([i])}
                        disabled={!canDraw || isLocked}
                        aria-label={localized(`Randomizar o ${i + 1}º`, `Randomize slot ${i + 1}`)}
                        title={localized('Randomizar este', 'Randomize this one')}
                      >
                        <Dices aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={`tb-icon-button rd-lock${isLocked ? ' is-active' : ''}`}
                        aria-pressed={isLocked}
                        onClick={() => toggleLock(i)}
                        disabled={!pokemon}
                        aria-label={localized(`Travar o ${i + 1}º`, `Lock slot ${i + 1}`)}
                        title={
                          isLocked ? localized('Destravar', 'Unlock') : localized('Travar', 'Lock')
                        }
                      >
                        {isLocked ? <Lock aria-hidden="true" /> : <LockOpen aria-hidden="true" />}
                      </button>
                    </span>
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
