import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Check, RefreshCw, Share2 } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameHeader } from '@/components/games/GameHeader';
import { GuessInput } from '@/components/games/GuessInput';
import { TypeBadge } from '@/components/TypeBadge';
import { localized } from '@/lib/language';
import { TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import {
  REGIONS,
  REGION_LABELS,
  artworkUrl,
  monName,
  spriteUrl,
  useGamesData,
  type GameMon,
} from '@/features/games/data';
import { loadState, saveState, shortDate, todayKey } from '@/features/games/daily';
import { useSilhouetteOrigin } from '@/features/games/useSilhouetteOrigin';
import {
  MAX_TRIES,
  SILHOUETTE_ZOOM,
  compare,
  dailyTarget,
  poolFor,
  randomTarget,
  zoomOrigin,
  type Comparison,
  type Scope,
  type WhoMode,
} from '@/features/games/whos-that';
import './teambuilder.css';
import './games.css';

interface SavedRound {
  target: number;
  guesses: number[];
  done: boolean;
  won: boolean;
}

/** As in the card game: Basic, Stage 1, Stage 2. */
const STAGE_LABELS = [
  '',
  localized('Básico', 'Basic'),
  localized('Estágio 1', 'Stage 1'),
  localized('Estágio 2', 'Stage 2'),
];
const COLUMNS: Record<Comparison['key'], string> = {
  type1: localized('Tipo 1', 'Type 1'),
  type2: localized('Tipo 2', 'Type 2'),
  region: localized('Região', 'Region'),
  stage: localized('Estágio', 'Stage'),
  height: localized('Altura', 'Height'),
  weight: localized('Peso', 'Weight'),
  number: localized('Nº', 'No.'),
};

function cellText(item: Comparison) {
  switch (item.key) {
    case 'type1':
    case 'type2':
      return item.value ? (TYPE_TRANSLATIONS[item.value as string] ?? item.value) : '—';
    case 'region':
      return REGION_LABELS[item.value as keyof typeof REGION_LABELS];
    case 'stage':
      return STAGE_LABELS[item.value as number];
    case 'height':
      return `${((item.value as number) / 10).toLocaleString()} m`;
    case 'weight':
      return `${((item.value as number) / 10).toLocaleString()} kg`;
    case 'number':
      return `#${String(item.value).padStart(4, '0')}`;
  }
}

function Silhouette({
  target,
  seed,
  level,
  done,
}: {
  target: GameMon;
  seed: string;
  level: number;
  done: boolean;
}) {
  const url = artworkUrl(target.id);
  const { origin, ready } = useSilhouetteOrigin(url, seed, zoomOrigin(target, seed));
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="gm-silhouette" aria-label={localized('Silhueta', 'Silhouette')}>
      <img
        src={url}
        alt={done ? monName(target) : ''}
        className={`${done ? 'is-revealed' : ''}${loaded && ready ? ' is-loaded' : ''}`}
        style={{
          transform: `scale(${SILHOUETTE_ZOOM[level]})`,
          transformOrigin: `${origin.x}% ${origin.y}%`,
        }}
        onLoad={() => setLoaded(true)}
        draggable={false}
      />
      {!done && (
        <span className="gm-zoom">
          {localized('Zoom', 'Zoom')} {level + 1}/{SILHOUETTE_ZOOM.length}
        </span>
      )}
    </div>
  );
}

export default function WhoIsThatPage() {
  const { data, isError } = useGamesData();
  const [mode, setMode] = useState<WhoMode>('silhueta');
  const [scope, setScope] = useState<Scope>('nacional');
  /** Daily round (saved) or a free round after it (not saved). */
  const [free, setFree] = useState<SavedRound | null>(null);
  const day = todayKey();
  const key = `quem-e:${day}:${mode}:${scope}`;

  const daily = useMemo(
    () => (data ? dailyTarget(data, mode, scope, day) : null),
    [data, mode, scope, day],
  );
  const [round, setRound] = useState<SavedRound | null>(null);
  useEffect(() => {
    if (!daily) return;
    const saved = loadState<SavedRound>(key);
    setRound(
      saved && saved.target === daily.id
        ? saved
        : { target: daily.id, guesses: [], done: false, won: false },
    );
    setFree(null);
  }, [daily, key]);
  useEffect(() => {
    if (round) saveState(key, round);
  }, [round, key]);

  const pool = useMemo(() => (data ? poolFor(data, scope) : []), [data, scope]);
  const [copied, setCopied] = useState(false);

  if (isError)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page">
          <p>{localized('Não foi possível carregar o jogo.', 'Could not load the game.')}</p>
        </div>
      </PokedexFrame>
    );
  const current = free ?? round;
  const target = current && data?.byId.get(current.target);
  if (!data || !current || !target)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );

  const update = (next: SavedRound) => (free ? setFree(next) : setRound(next));
  const guessed = current.guesses.map((id) => data.byId.get(id)).filter((m): m is GameMon => !!m);
  const tries = MAX_TRIES[mode];
  const guess = (mon: GameMon) => {
    if (current.done) return;
    const guesses = [...current.guesses, mon.id];
    const won = mon.id === target.id;
    update({ ...current, guesses, won, done: won || guesses.length >= tries });
  };
  const misses = current.guesses.filter((id) => id !== target.id).length;
  const level = current.done
    ? SILHOUETTE_ZOOM.length - 1
    : Math.min(misses, SILHOUETTE_ZOOM.length - 1);
  const seed = free ? `free:${current.target}` : key;

  const share = async () => {
    const marks = current.guesses.map((id) => (id === target.id ? '🟩' : '🟥')).join('');
    const where = scope === 'nacional' ? 'Nacional' : REGION_LABELS[scope];
    const text = `${localized('Quem é esse Pokémon?', "Who's that Pokémon?")} ${shortDate(day)} · ${
      mode === 'silhueta' ? localized('silhueta', 'silhouette') : localized('pistas', 'clues')
    } · ${where}\n${marks} ${current.won ? `${current.guesses.length}/${tries}` : `X/${tries}`}\nadibdex.com/jogos/quem-e-esse-pokemon`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o resultado:', 'Copy the result:'), text);
    }
  };

  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <GameHeader
          game="quem-e"
          title={localized('Quem é esse Pokémon?', "Who's that Pokémon?")}
          tagline={localized('Pela silhueta ou pelas pistas', 'By silhouette or by clues')}
          aside={free ? localized('livre', 'free') : shortDate(day)}
        />

        <div className="tb-toolbar">
          <div className="tb-settings">
            <div className="tb-setting">
              <span id="gm-who-mode">{localized('Modo', 'Mode')}</span>
              <div className="tb-segmented" role="radiogroup" aria-labelledby="gm-who-mode">
                {(
                  [
                    ['silhueta', localized('Silhueta', 'Silhouette')],
                    ['dados', localized('Pistas', 'Clues')],
                  ] as [WhoMode, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={mode === value}
                    onClick={() => setMode(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <label className="tb-setting">
              <span>{localized('Pokédex', 'Pokédex')}</span>
              <select value={scope} onChange={(e) => setScope(e.target.value as Scope)}>
                <option value="nacional">{localized('Nacional', 'National')}</option>
                {REGIONS.filter((r) => r !== 'hisui').map((r) => (
                  <option key={r} value={r}>
                    {REGION_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="gm-counters" aria-live="polite">
            <span>
              {localized('Tentativas', 'Tries')}:{' '}
              <strong>
                {current.guesses.length}/{tries}
              </strong>
            </span>
          </div>
        </div>
        <p className="tb-note">
          {mode === 'silhueta'
            ? localized(
                'A silhueta começa bem de perto e se afasta a cada erro. São 5 tentativas.',
                'The silhouette starts very close and zooms out at each miss. 5 tries.',
              )
            : localized(
                'Cada palpite vira pistas sobre o Pokémon secreto: tipos, região, estágio, altura, peso e número. São 8 tentativas.',
                'Each guess turns into clues about the secret Pokémon: types, region, stage, height, weight and number. 8 tries.',
              )}
        </p>

        {mode === 'silhueta' && (
          <Silhouette
            // A new element per round: the next Pokémon never shows up revealed while it loads.
            key={`${seed}:${target.id}`}
            target={target}
            seed={seed}
            level={level}
            done={current.done}
          />
        )}

        {!current.done && (
          <section className="tb-panel gm-ask">
            <GuessInput
              pool={pool}
              used={new Set(current.guesses)}
              onPick={guess}
              placeholder={localized('Quem é?', 'Who is it?')}
              hideSprites={mode === 'silhueta'}
            />
          </section>
        )}

        {mode === 'dados' && guessed.length > 0 && (
          <>
            <p className="gm-legend" aria-hidden="true">
              <span>
                <i className="is-match" />
                {localized('igual', 'same')}
              </span>
              <span>
                <i className="is-close" />
                {localized('tipo na outra posição', 'type in the other slot')}
              </span>
              <span>
                <i className="is-miss" />
                {localized('diferente', 'different')}
              </span>
              <span>
                <ArrowUp className="gm-legend-arrow" />
                <ArrowDown className="gm-legend-arrow" />
                {localized('o certo é maior / menor', 'the answer is higher / lower')}
              </span>
            </p>
            <ol className="gm-clues" aria-label={localized('Palpites', 'Guesses')}>
              {[...guessed].reverse().map((mon) => (
                <li key={mon.id} className="gm-clue">
                  <span className="gm-clue-mon">
                    <img src={spriteUrl(mon.id)} alt="" />
                    <span>{monName(mon)}</span>
                  </span>
                  {compare(mon, target).map((item) => (
                    <span key={item.key} className={`gm-clue-tile is-${item.verdict}`}>
                      <small>{COLUMNS[item.key]}</small>
                      <strong>
                        {(item.key === 'type1' || item.key === 'type2') && item.value && (
                          <span
                            className="gm-type-dot"
                            style={{ '--dot': `var(--type-${item.value})` } as CSSProperties}
                            aria-hidden="true"
                          />
                        )}
                        {cellText(item)}
                        {item.verdict === 'higher' && (
                          <ArrowUp aria-label={localized('o certo é maior', 'higher')} />
                        )}
                        {item.verdict === 'lower' && (
                          <ArrowDown aria-label={localized('o certo é menor', 'lower')} />
                        )}
                      </strong>
                    </span>
                  ))}
                </li>
              ))}
            </ol>
          </>
        )}

        {mode === 'silhueta' && guessed.some((m) => m.id !== target.id) && (
          <ul className="gm-misses" aria-label={localized('Erros', 'Misses')}>
            {guessed
              .filter((m) => m.id !== target.id)
              .map((mon) => (
                <li key={mon.id}>
                  <img src={spriteUrl(mon.id)} alt="" />
                  {monName(mon)}
                </li>
              ))}
          </ul>
        )}

        {current.done && (
          <section className="tb-panel gm-result">
            <div className="gm-reveal">
              <img src={spriteUrl(target.id)} alt="" />
              <div>
                <h3>
                  {current.won
                    ? localized(`Acertou: ${monName(target)}!`, `Got it: ${monName(target)}!`)
                    : localized(`Era ${monName(target)}.`, `It was ${monName(target)}.`)}
                </h3>
                <div className="tb-types">
                  {target.types.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                </div>
                <Link to={`/pokemon/${target.id}`} className="tb-inline-link">
                  {localized('ver na Pokédex', 'see in the Pokédex')}
                </Link>
              </div>
            </div>
            <div className="gm-result-actions">
              {!free && (
                <button type="button" className="tb-button" onClick={share}>
                  {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
                  {copied
                    ? localized('Resultado copiado', 'Result copied')
                    : localized('Compartilhar resultado', 'Share result')}
                </button>
              )}
              <button
                type="button"
                className="tb-button"
                onClick={() =>
                  setFree({
                    target: randomTarget(data, mode, scope).id,
                    guesses: [],
                    done: false,
                    won: false,
                  })
                }
              >
                <RefreshCw aria-hidden="true" />
                {localized('Jogar outro (livre)', 'Play another (free)')}
              </button>
              {free && (
                <button type="button" className="tb-button" onClick={() => setFree(null)}>
                  {localized('Voltar ao desafio do dia', "Back to today's challenge")}
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </PokedexFrame>
  );
}
