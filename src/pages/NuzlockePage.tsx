import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Link2, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide } from '@/components/GameGuide';
import { QueryErrorState } from '@/components/QueryErrorState';
import { GuessInput } from '@/components/games/GuessInput';
import { Ball } from '@/components/games/BallTeam';
import { TypeBadge } from '@/components/TypeBadge';
import { getSiteLanguage, localized } from '@/lib/language';
import { VERSION_GROUP_NAMES } from '@/lib/pokemon/constants';
import { dexNumber, monName, spriteUrl, useGamesData, type GameMon } from '@/features/games/data';
import { useGameDex } from '@/features/teambuilder/data';
import { teamBuilderCode } from '@/features/games/randomizer';
import { useNuzlockeData } from '@/features/extras/data';
import {
  MAX_ENTRIES,
  NUZLOCKE_GAMES,
  STARTER_PLACE,
  cleanText,
  counts,
  decodeRun,
  encodeRun,
  isSurvivor,
  placeLabel,
  sortPlaces,
  usedPlaces,
  type NuzlockeEntry,
  type NuzlockeRun,
  type NuzlockeStatus,
} from '@/features/extras/nuzlocke';
import './teambuilder.css';
import './games.css';
import './extras.css';

/** Regional forms exist from the generation of their region on. */
const FORM_GENERATION: Record<string, number> = { alola: 7, galar: 8, hisui: 8, paldea: 9 };

const STATUSES: { id: NuzlockeStatus; label: string }[] = [
  { id: 'alive', label: localized('Vivo', 'Alive') },
  { id: 'box', label: localized('Na Box', 'In Box') },
  { id: 'dead', label: localized('Derrotado', 'Fainted') },
  { id: 'missed', label: localized('Escapou', 'Got away') },
];

const LAST_RUN_KEY = 'adibdex-nuzlocke-last-v1';
function readLastRun() {
  try {
    return localStorage.getItem(LAST_RUN_KEY) || undefined;
  } catch {
    return undefined;
  }
}
function saveLastRun(code: string | undefined) {
  try {
    if (code) localStorage.setItem(LAST_RUN_KEY, code);
    else localStorage.removeItem(LAST_RUN_KEY);
  } catch {
    // Storage can be unavailable (private mode); the link still holds the run.
  }
}

const portuguese = getSiteLanguage() === 'pt';
const showPlace = (place: string) =>
  place === STARTER_PLACE ? localized('Inicial', 'Starter') : placeLabel(place, portuguese);

const START: NuzlockeRun = { game: 'firered-leafgreen', entries: [] };
const TEAM_LIMIT = 6;

export default function NuzlockePage() {
  const { code: linkCode } = useParams();
  const [code] = useState(() => linkCode ?? readLastRun());
  const navigate = useNavigate();
  const [run, setRun] = useState<NuzlockeRun>(START);
  const [ready, setReady] = useState(!code);
  const [copied, setCopied] = useState(false);
  const [picking, setPicking] = useState<number | null>(null);
  const lastCode = useRef<string | undefined>(linkCode);
  const games = useGamesData();
  const places = useNuzlockeData();

  // Open the link (or this device's last run) once.
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    void decodeRun(code).then((loaded) => {
      if (cancelled) return;
      if (loaded && NUZLOCKE_GAMES.some((g) => g.id === loaded.game)) setRun(loaded);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
    // Only the first address matters; later ones are written by this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the address (and this device) in sync, so the current link is always the run.
  useEffect(() => {
    if (!ready) return;
    let done = false;
    const timer = window.setTimeout(() => {
      done = true;
      void (async () => {
        const next = run.entries.length ? await encodeRun(run) : undefined;
        saveLastRun(next);
        if (next === lastCode.current) return;
        lastCode.current = next;
        navigate(next ? `/extras/nuzlocke/${next}` : '/extras/nuzlocke/', { replace: true });
      })();
    }, 300);
    return () => {
      window.clearTimeout(timer);
      // Leaving right after a change: still remember it on this device.
      if (!done)
        void (run.entries.length ? encodeRun(run) : Promise.resolve(undefined)).then(saveLastRun);
    };
  }, [run, ready, navigate]);

  const gameInfo = NUZLOCKE_GAMES.find((g) => g.id === run.game) ?? NUZLOCKE_GAMES[0];
  const pool = useMemo(
    () =>
      (games.data?.pokemon ?? []).filter((mon) =>
        mon.flags.includes('regional-form')
          ? gameInfo.generation >= (FORM_GENERATION[mon.region] ?? 99)
          : dexNumber(mon) <= gameInfo.lastSpecies,
      ),
    [games.data, gameInfo],
  );
  const gamePlaces = useMemo(
    () => sortPlaces(places.data?.games[run.game] ?? []),
    [places.data, run.game],
  );
  const used = usedPlaces(run);
  const tally = counts(run);
  const survivors = run.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => isSurvivor(entry));

  const update = (index: number, change: Partial<NuzlockeEntry>) =>
    setRun((current) => ({
      ...current,
      entries: current.entries.map((e, i) => (i === index ? { ...e, ...change } : e)),
    }));
  const remove = (index: number) => {
    setPicking(null);
    setRun((current) => ({ ...current, entries: current.entries.filter((_, i) => i !== index) }));
  };
  const add = (place: string) => {
    if (!place || used.has(place.toLowerCase()) || run.entries.length >= MAX_ENTRIES) return;
    setRun((current) => ({
      ...current,
      entries: [...current.entries, { place, pokemon: 0, status: 'alive', nickname: '' }],
    }));
    setPicking(run.entries.length);
  };

  const isError = games.isError || places.isError;
  const loading = !ready || !games.data || !places.data;

  return (
    <PokedexFrame>
      <div className="tb-page gm-page nz-page">
        <div className="tb-top">
          <Link
            to="/extras/"
            className="tb-button tb-back"
            aria-label={localized('Extras', 'Extras')}
            title={localized('Extras', 'Extras')}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h2>Nuzlocke Tracker</h2>
        </div>
        <p className="tb-note">
          {localized(
            'Escolha o jogo, registre o primeiro Pokémon de cada rota e marque quem está vivo, na Box ou foi derrotado. Tudo fica no link e neste aparelho, sem login: guarde o link para continuar de outro lugar. Na hora da Liga, mande os sobreviventes direto para o Team Builder.',
            'Pick the game, log the first Pokémon of each route and mark who is alive, in the Box or fainted. Everything stays in the link and on this device, with no login: keep the link to continue elsewhere. When the League comes, send the survivors straight to the Team Builder.',
          )}
        </p>

        {isError ? (
          <QueryErrorState
            onRetry={() => {
              void games.refetch();
              void places.refetch();
            }}
          />
        ) : loading ? (
          <p className="tb-note" aria-busy="true">
            {localized('Carregando…', 'Loading…')}
          </p>
        ) : (
          <>
            <div className="tb-settings nz-settings">
              <label className="tb-setting">
                <span>{localized('Jogo', 'Game')}</span>
                <select
                  value={run.game}
                  onChange={(event) =>
                    setRun((current) => ({ ...current, game: event.target.value }))
                  }
                >
                  {NUZLOCKE_GAMES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {VERSION_GROUP_NAMES[g.id]}
                    </option>
                  ))}
                </select>
              </label>
              <CopyRunLink run={run} copied={copied} setCopied={setCopied} />
              <ClearRun
                disabled={!run.entries.length}
                onClear={() => {
                  setPicking(null);
                  setRun((current) => ({ ...current, entries: [] }));
                }}
              />
            </div>

            <ul className="nz-tally" aria-label={localized('Resumo', 'Summary')}>
              {STATUSES.map(({ id, label }) => (
                <li key={id} className={`nz-status-${id}`}>
                  <strong>{tally[id]}</strong>
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <SurvivorsPanel
              key={run.game}
              game={run.game}
              survivors={survivors.map(({ entry }) => entry)}
              byId={games.data!.byId}
            />

            <AddPlace
              places={gamePlaces}
              used={used}
              onAdd={add}
              hasStarter={used.has(STARTER_PLACE)}
            />

            {run.entries.length === 0 ? (
              <p className="tb-note nz-empty">
                {localized(
                  'Nenhum encontro ainda. Comece pelo inicial e vá adicionando cada rota quando chegar nela.',
                  'No encounters yet. Start with your starter and add each route when you reach it.',
                )}
              </p>
            ) : (
              <ol className="nz-entries" aria-label={localized('Encontros', 'Encounters')}>
                {run.entries.map((entry, index) => (
                  <EntryRow
                    key={`${entry.place}-${index}`}
                    entry={entry}
                    index={index}
                    mon={games.data!.byId.get(entry.pokemon)}
                    met={gamePlaces.find((p) => p.name === entry.place)?.pokemon ?? []}
                    pool={pool}
                    byId={games.data!.byId}
                    picking={picking === index}
                    setPicking={(on) => setPicking(on ? index : null)}
                    onChange={(change) => update(index, change)}
                    onRemove={() => remove(index)}
                  />
                ))}
              </ol>
            )}
          </>
        )}
        <GameGuide id="nuzlocke" />
      </div>
    </PokedexFrame>
  );
}

function AddPlace({
  places,
  used,
  onAdd,
  hasStarter,
}: {
  places: { name: string }[];
  used: Set<string>;
  onAdd: (place: string) => void;
  hasStarter: boolean;
}) {
  const [choice, setChoice] = useState('');
  const [custom, setCustom] = useState('');
  const other = choice === '*other';
  const place = other ? cleanText(custom).trim() : choice;
  const taken = !!place && used.has(place.toLowerCase());
  const submit = () => {
    if (!place || taken) return;
    onAdd(place);
    setChoice('');
    setCustom('');
  };
  return (
    <section className="tb-panel nz-add" aria-labelledby="nz-add-title">
      <h3 id="nz-add-title">{localized('Novo encontro', 'New encounter')}</h3>
      <div className="nz-add-row">
        <label className="tb-setting">
          <span>{localized('Lugar', 'Place')}</span>
          <select value={choice} onChange={(event) => setChoice(event.target.value)}>
            <option value="">
              {localized('Escolha a rota ou o lugar', 'Choose the route or place')}
            </option>
            <option value={STARTER_PLACE} disabled={hasStarter}>
              {localized('Inicial', 'Starter')}
              {hasStarter ? localized(' (já registrado)', ' (already logged)') : ''}
            </option>
            {places.map(({ name }) => {
              const done = used.has(name.toLowerCase());
              return (
                <option key={name} value={name} disabled={done}>
                  {placeLabel(name, portuguese)}
                  {done ? localized(' (já registrado)', ' (already logged)') : ''}
                </option>
              );
            })}
            <option value="*other">{localized('Outro lugar…', 'Another place…')}</option>
          </select>
        </label>
        {other && (
          <label className="tb-setting nz-custom">
            <span>{localized('Nome do lugar', 'Place name')}</span>
            <input
              type="text"
              value={custom}
              maxLength={40}
              onChange={(event) => setCustom(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && submit()}
              placeholder={localized('Ex.: presente em Celadon', 'E.g. Celadon gift')}
            />
          </label>
        )}
        <button type="button" className="tb-button" onClick={submit} disabled={!place || taken}>
          <Plus aria-hidden="true" />
          {localized('Adicionar', 'Add')}
        </button>
      </div>
      {taken && (
        <p className="tb-note tb-bad">
          {localized(
            'Esse lugar já tem um encontro: na regra do Nuzlocke, vale só o primeiro.',
            'That place already has an encounter: in a Nuzlocke, only the first one counts.',
          )}
        </p>
      )}
    </section>
  );
}

function EntryRow({
  entry,
  index,
  mon,
  met,
  pool,
  byId,
  picking,
  setPicking,
  onChange,
  onRemove,
}: {
  entry: NuzlockeEntry;
  index: number;
  mon?: GameMon;
  met: number[];
  pool: GameMon[];
  byId: Map<number, GameMon>;
  picking: boolean;
  setPicking: (on: boolean) => void;
  onChange: (change: Partial<NuzlockeEntry>) => void;
  onRemove: () => void;
}) {
  const metHere = met.map((id) => byId.get(id)).filter((m): m is GameMon => !!m);
  const pick = (picked: GameMon) => {
    onChange({ pokemon: picked.id, status: entry.status === 'missed' ? 'alive' : entry.status });
    setPicking(false);
  };
  const place = showPlace(entry.place);
  return (
    <li className={`nz-entry nz-status-${entry.status}`}>
      <div className="nz-entry-head">
        <span className="nz-place">
          <span className="nz-number">{index + 1}</span>
          {place}
        </span>
        <button
          type="button"
          className="tb-icon-button tb-button--quiet"
          onClick={onRemove}
          aria-label={localized(`Apagar ${place}`, `Delete ${place}`)}
          title={localized('Apagar', 'Delete')}
        >
          <Trash2 aria-hidden="true" />
        </button>
      </div>
      <div className="nz-entry-body">
        <div className="nz-mon">
          {mon ? (
            <>
              <img src={spriteUrl(mon.id)} alt="" loading="lazy" />
              <span className="nz-mon-text">
                <strong>{entry.nickname || monName(mon)}</strong>
                {entry.nickname && <small>{monName(mon)}</small>}
                <span className="tb-types">
                  {mon.types.map((type) => (
                    <TypeBadge key={type} type={type} />
                  ))}
                </span>
              </span>
            </>
          ) : (
            <span className="nz-mon-empty">
              {entry.status === 'missed'
                ? localized('Nenhum Pokémon capturado aqui', 'No Pokémon caught here')
                : localized('Escolha o Pokémon encontrado', 'Choose the Pokémon you met')}
            </span>
          )}
        </div>
        <div className="nz-entry-controls">
          <div
            className="tb-segmented nz-statuses"
            role="radiogroup"
            aria-label={localized(`Situação em ${place}`, `Status at ${place}`)}
          >
            {STATUSES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={entry.status === id}
                onClick={() => onChange({ status: id })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="nz-entry-actions">
            <label className="nz-nickname">
              <span className="sr-only">{localized('Apelido', 'Nickname')}</span>
              <input
                type="text"
                value={entry.nickname}
                maxLength={12}
                onChange={(event) => onChange({ nickname: cleanText(event.target.value, 12) })}
                placeholder={localized('Apelido', 'Nickname')}
                disabled={!mon}
              />
            </label>
            <button
              type="button"
              className="tb-button"
              aria-expanded={picking}
              onClick={() => setPicking(!picking)}
            >
              <RefreshCw aria-hidden="true" />
              {mon
                ? localized('Trocar (evoluiu)', 'Change (evolved)')
                : localized('Escolher Pokémon', 'Choose Pokémon')}
            </button>
          </div>
        </div>
      </div>
      {picking && (
        <div className="nz-picker">
          {metHere.length > 0 && (
            <>
              <p className="tb-note">
                {localized('Encontrados neste lugar:', 'Found in this place:')}
              </p>
              <ul className="nz-met">
                {metHere.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => pick(m)} title={monName(m)}>
                      <img src={spriteUrl(m.id)} alt="" loading="lazy" />
                      <span>{monName(m)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <GuessInput
            pool={pool}
            onPick={pick}
            autoFocus={!metHere.length}
            placeholder={localized(
              'Busque qualquer Pokémon (presente, troca, evolução)',
              'Search any Pokémon (gift, trade, evolution)',
            )}
          />
        </div>
      )}
    </li>
  );
}

/** The run's survivors, up to six of them chosen for the League team in the Team Builder. */
function SurvivorsPanel({
  game,
  survivors,
  byId,
}: {
  game: string;
  survivors: NuzlockeEntry[];
  byId: Map<number, GameMon>;
}) {
  const navigate = useNavigate();
  const mons = survivors
    .map((entry) => ({ entry, mon: byId.get(entry.pokemon) }))
    .filter((s): s is { entry: NuzlockeEntry; mon: GameMon } => !!s.mon);
  // Chosen by place (one encounter each); by default the party ("Vivo") first, then the Box.
  const [chosen, setChosen] = useState<Set<string> | null>(null);
  const defaults = new Set(
    [
      ...mons.filter(({ entry }) => entry.status === 'alive'),
      ...mons.filter(({ entry }) => entry.status === 'box'),
    ]
      .slice(0, TEAM_LIMIT)
      .map(({ entry }) => entry.place),
  );
  const selected = new Set(
    [...(chosen ?? defaults)].filter((place) => mons.some(({ entry }) => entry.place === place)),
  );
  const [opening, setOpening] = useState(false);
  const dex = useGameDex(opening ? game : '');

  useEffect(() => {
    if (!opening || !dex.dex) return;
    const team = mons
      .filter(({ entry }) => selected.has(entry.place))
      .map(({ mon }) => ({ id: mon.id, name: mon.name }));
    void teamBuilderCode(team, game, dex.dex).then((code) => {
      setOpening(false);
      // The builder fills in natures and moves for the game, since the link has species only.
      navigate(`/teambuilder/${code}/`, { state: { fill: true } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening, dex.dex]);

  const toggle = (place: string) => {
    const next = new Set(selected);
    if (!next.delete(place)) {
      if (next.size >= TEAM_LIMIT) return;
      next.add(place);
    }
    setChosen(next);
  };

  return (
    <section className="tb-panel nz-survivors" aria-labelledby="nz-survivors-title">
      <div className="tb-panel-head">
        <h3 id="nz-survivors-title">{localized('Sobreviventes', 'Survivors')}</h3>
        <button
          type="button"
          className="tb-button"
          onClick={() => setOpening(true)}
          disabled={!selected.size || opening}
        >
          <Users aria-hidden="true" />
          {localized('Montar time no Team Builder', 'Build the team in the Team Builder')}
        </button>
      </div>
      {mons.length === 0 ? (
        <p className="tb-note">
          {localized(
            'Quem estiver Vivo ou Na Box aparece aqui. Escolha até 6 para montar o time da Liga.',
            'Pokémon that are Alive or In Box show up here. Pick up to 6 to build your League team.',
          )}
        </p>
      ) : (
        <>
          <p className="tb-note">
            {localized(
              `Toque para escolher até 6 (${selected.size} de ${TEAM_LIMIT}). O Team Builder abre em ${VERSION_GROUP_NAMES[game]} com natureza e golpes sugeridos.`,
              `Tap to pick up to 6 (${selected.size} of ${TEAM_LIMIT}). The Team Builder opens in ${VERSION_GROUP_NAMES[game]} with suggested natures and moves.`,
            )}
          </p>
          <ul className="nz-survivor-list">
            {mons.map(({ entry, mon }) => {
              const on = selected.has(entry.place);
              const name = entry.nickname || monName(mon);
              return (
                <li key={entry.place}>
                  <button
                    type="button"
                    className={`nz-survivor${on ? ' is-chosen' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(entry.place)}
                    disabled={!on && selected.size >= TEAM_LIMIT}
                  >
                    <span className="gm-ball-slot">
                      <Ball faded={!on} />
                      <img src={spriteUrl(mon.id)} alt="" loading="lazy" />
                    </span>
                    <span className="nz-survivor-name">{name}</span>
                    <span className="nz-survivor-status">
                      {on && <Check aria-hidden="true" />}
                      {entry.status === 'box'
                        ? localized('Na Box', 'In Box')
                        : localized('Vivo', 'Alive')}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {dex.isError && opening && (
        <p className="tb-note tb-bad">
          {localized(
            'Não deu para abrir o Team Builder. Tente de novo.',
            'Could not open the Team Builder. Try again.',
          )}
        </p>
      )}
    </section>
  );
}

function CopyRunLink({
  run,
  copied,
  setCopied,
}: {
  run: NuzlockeRun;
  copied: boolean;
  setCopied: (value: boolean) => void;
}) {
  const copy = async () => {
    const link = `${window.location.origin}/extras/nuzlocke/${await encodeRun(run)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o link da run:', 'Copy the run link:'), link);
    }
  };
  return (
    <button type="button" className="tb-button" onClick={copy} disabled={!run.entries.length}>
      {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
      {copied ? localized('Link copiado', 'Link copied') : localized('Copiar link', 'Copy link')}
    </button>
  );
}

/** Two steps, so a run is never lost to one stray tap. */
function ClearRun({ disabled, onClear }: { disabled: boolean; onClear: () => void }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirming]);
  return (
    <button
      type="button"
      className={`tb-button tb-button--quiet${confirming ? ' tb-bad' : ''}`}
      disabled={disabled}
      onClick={() => {
        if (!confirming) return setConfirming(true);
        setConfirming(false);
        onClear();
      }}
    >
      <Trash2 aria-hidden="true" />
      {confirming
        ? localized('Toque de novo para apagar', 'Tap again to delete')
        : localized('Nova run', 'New run')}
    </button>
  );
}
