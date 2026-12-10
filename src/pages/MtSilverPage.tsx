import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Crown, FastForward, Share2, Sparkles } from 'lucide-react';
import { localized } from '@/lib/language';
import {
  monName,
  shinySpriteUrl,
  spriteUrl,
  useGamesData,
  type GameMon,
} from '@/features/games/data';
import { loadState, saveState } from '@/features/games/daily';
import { LEAGUES, trainerSpriteUrl } from '@/features/games/career-data';
import {
  SILVER_KEY,
  arceusResultKey,
  silverResultKey,
  simulateMaster,
  type Duel,
  type SilverTrip,
} from '@/features/games/career';
import './teambuilder.css';
import './games.css';

/*
 * Mt. Silver: a secret last battle against Red, after beating Blue in the mega region. Not
 * listed anywhere (nor in the changelog): only reached from the button shown after the champion.
 */

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
const backSpriteUrl = (id: number, shiny: boolean) =>
  `${SPRITES}/back/${shiny ? 'shiny/' : ''}${id}.png`;

/** Each step of the live battle, in milliseconds. */
const STEP = 1250;
/** The intro: the place, Red in the dark, lit, his silence, then the challenge. */
const INTRO = [1300, 1700, 1400, 1400, 1500];

type Phase = 'send' | 'clash' | 'faint';
interface Frame {
  duel: number;
  phase: Phase;
  /** HP shown for each side, 0 to 1. */
  mineHp: number;
  foeHp: number;
  text: string;
}

/** The live battle, step by step: send out, trade hits, someone faints. */
function framesOf(duels: Duel[], byId: Map<number, GameMon>, shinies: number[]) {
  const name = (id: number, mine: boolean) => {
    const mon = byId.get(id);
    const text = mon ? monName(mon) : '???';
    return mine && shinies.includes(id) ? `${text} ✨` : text;
  };
  const hp = new Map<number, number>();
  const frames: Frame[] = [];
  let foeHp = 1;
  let lastFoe = -1;
  let lastMine = -1;
  let transformed = false;
  duels.forEach((duel, i) => {
    const mineStart = hp.get(duel.mine) ?? 1;
    const foeStart = duel.theirs === lastFoe ? foeHp : 1;
    const foeName = name(duel.theirs, false);
    const mineName = name(duel.mine, true);
    const sends: string[] = [];
    if (duel.theirs !== lastFoe)
      sends.push(localized(`Red enviou ${foeName}!`, `Red sent out ${foeName}!`));
    if (duel.mine !== lastMine) sends.push(localized(`Vai, ${mineName}!`, `Go, ${mineName}!`));
    if (duel.form && !transformed) {
      transformed = true;
      const formName = name(duel.form, false);
      sends.push(
        localized(
          `${mineName} se transformou em ${formName}!`,
          `${mineName} transformed into ${formName}!`,
        ),
      );
    }
    if (sends.length)
      frames.push({
        duel: i,
        phase: 'send',
        mineHp: mineStart,
        foeHp: foeStart,
        text: sends.join(' '),
      });
    const after = {
      mineHp: duel.won ? duel.mineHp : 0,
      foeHp: duel.won ? 0 : duel.theirsHp,
    };
    frames.push({
      duel: i,
      phase: 'clash',
      ...after,
      text:
        duel.hit >= 2
          ? localized('É super efetivo!', "It's super effective!")
          : duel.hit < 1
            ? localized('Não é muito efetivo…', "It's not very effective…")
            : localized('Os golpes se cruzam!', 'The attacks clash!'),
    });
    frames.push({
      duel: i,
      phase: 'faint',
      ...after,
      text: duel.won
        ? localized(`${foeName} de Red desmaiou!`, `Red's ${foeName} fainted!`)
        : localized(`Seu ${mineName} desmaiou!`, `Your ${mineName} fainted!`),
    });
    hp.set(duel.mine, after.mineHp);
    foeHp = after.foeHp;
    lastFoe = duel.won ? -1 : duel.theirs;
    lastMine = duel.won ? duel.mine : -1;
  });
  return frames;
}

function HpBar({ name, value }: { name: string; value: number }) {
  const tone = value > 0.5 ? 'is-high' : value > 0.2 ? 'is-mid' : 'is-low';
  return (
    <div className="ms-hp">
      <strong>{name}</strong>
      <div
        className="ms-hp-bar"
        role="meter"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
      >
        <span className={tone} style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}

/** Balls left on each side, as in the games. */
function Balls({ total, down, label }: { total: number; down: number; label: string }) {
  return (
    <span className="ms-balls" role="img" aria-label={`${label}: ${total - down}/${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < down ? 'is-down' : undefined} />
      ))}
    </span>
  );
}

export default function MtSilverPage() {
  const { data } = useGamesData();
  const trip = useMemo(() => loadState<SilverTrip>(SILVER_KEY), []);
  const shinies = useMemo(() => trip?.shinies ?? [], [trip]);
  const [intro, setIntro] = useState(0);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [redFailed, setRedFailed] = useState(false);
  const navigate = useNavigate();
  /** The screen fades to white before Arceus. */
  const [leaving, setLeaving] = useState(false);

  const team = useMemo(
    () =>
      data && trip ? (trip.picks.map((id) => data.byId.get(id)).filter(Boolean) as GameMon[]) : [],
    [data, trip],
  );
  const battle = useMemo(
    () =>
      data && trip && team.length
        ? simulateMaster(data, team, trip.region, trip.seed, trip.mode)
        : null,
    [data, trip, team],
  );
  const frames = useMemo(
    () => (battle && data ? framesOf(battle.duels, data.byId, shinies) : []),
    [battle, data, shinies],
  );

  const inBattle = intro >= INTRO.length;
  // Step 0 is the challenge; step n shows frame n - 1; one more step after the last ends it.
  const over = inBattle && frames.length > 0 && step > frames.length;

  // The intro plays on its own; a tap skips it.
  useEffect(() => {
    if (inBattle) return;
    const timer = window.setTimeout(() => setIntro((n) => n + 1), INTRO[intro]);
    return () => window.clearTimeout(timer);
  }, [intro, inBattle]);
  // Once the battle starts, Red has been faced: the way up closes behind (the result is set).
  useEffect(() => {
    if (inBattle && battle && trip) saveState(silverResultKey(trip.seed), battle.won);
  }, [inBattle, battle, trip]);
  // Then the battle, one step at a time.
  useEffect(() => {
    if (!inBattle || over || !frames.length) return;
    const timer = window.setTimeout(() => setStep((n) => n + 1), step === 0 ? 900 : STEP);
    return () => window.clearTimeout(timer);
  }, [inBattle, over, step, frames.length]);

  const red = trip ? LEAGUES[trip.region]?.master : undefined;
  if (!trip || !red) return <Navigate to="/jogos/mestre-pokemon/" replace />;

  const frame = step > 0 ? frames[Math.min(step, frames.length) - 1] : undefined;
  const duel = frame && battle ? battle.duels[frame.duel] : undefined;
  const mine = duel && data?.byId.get(duel.mine);
  const foe = duel && data?.byId.get(duel.theirs);
  const settled =
    frame && battle ? battle.duels.slice(0, frame.duel + (frame.phase === 'faint' ? 1 : 0)) : [];
  const redDown = settled.filter((d) => d.won).length;
  const mineDown = settled.filter((d) => !d.won).length;
  const won = !!battle?.won;
  const shinyName = (mon: GameMon) => `${monName(mon)}${shinies.includes(mon.id) ? ' ✨' : ''}`;

  const share = async () => {
    const result = won
      ? localized('Venci o Red! 👑', 'I beat Red! 👑')
      : localized('Red venceu…', 'Red won…');
    const text = `Mestre Pokémon${trip.mode === 'hard' ? ' HARD' : ''} · ${localized('Monte Prateado', 'Mt. Silver')} 🏔️\n${result}\n${team
      .map(shinyName)
      .join(', ')}\nadibdex.com/jogos/mestre-pokemon`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o resultado:', 'Copy the result:'), text);
    }
  };

  return (
    <div className={`ms-page${inBattle ? ' is-battle' : ''}`}>
      <div className="ms-snow" aria-hidden="true" />
      <Link to="/jogos/mestre-pokemon/" className="ms-back">
        <ArrowLeft aria-hidden="true" />
        {localized('Voltar', 'Back')}
      </Link>

      {!inBattle && (
        <button
          type="button"
          className="ms-intro"
          onClick={() => setIntro(INTRO.length)}
          aria-label={localized('Pular a introdução', 'Skip the intro')}
        >
          <span className={`ms-red${intro >= 1 ? ' is-there' : ''}${intro >= 2 ? ' is-lit' : ''}`}>
            <img
              src={redFailed ? spriteUrl(red.team[red.team.length - 1]) : trainerSpriteUrl(red)}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setRedFailed(true)}
            />
          </span>
          <p className="ms-dialog" aria-live="polite">
            {intro === 0
              ? localized('Monte Prateado', 'Mt. Silver')
              : intro < 4
                ? '…'
                : localized('Red quer batalhar!', 'Red wants to battle!')}
          </p>
        </button>
      )}

      {inBattle && battle && (
        <section
          className="ms-arena"
          aria-label={localized('Batalha contra Red', 'Battle against Red')}
        >
          <div className="ms-side ms-side--foe">
            {frame && duel && foe && (
              <>
                <div className="ms-card">
                  <Balls
                    total={red.team.length}
                    down={redDown}
                    label={localized('Time do Red', "Red's team")}
                  />
                  <HpBar name={monName(foe)} value={frame.foeHp} />
                </div>
                <img
                  key={`foe-${duel.theirs}`}
                  className={`ms-mon${frame.phase === 'faint' && duel.won ? ' is-fainted' : ''}${
                    frame.phase === 'clash' && !duel.won ? ' is-hitting' : ''
                  }`}
                  src={spriteUrl(foe.id)}
                  alt={monName(foe)}
                />
              </>
            )}
          </div>
          <div className="ms-side ms-side--mine">
            {frame && duel && mine && (
              <>
                <img
                  key={`mine-${duel.mine}-${duel.form ?? ''}`}
                  className={`ms-mon ms-mon--back${
                    frame.phase === 'faint' && !duel.won ? ' is-fainted' : ''
                  }${frame.phase === 'clash' && duel.won ? ' is-hitting' : ''}`}
                  src={backSpriteUrl(duel.form ?? mine.id, shinies.includes(mine.id))}
                  onError={(e) => {
                    // Not every form has a back sprite: the front one will do.
                    const front = shinies.includes(mine.id)
                      ? shinySpriteUrl(duel.form ?? mine.id)
                      : spriteUrl(duel.form ?? mine.id);
                    if (e.currentTarget.src !== front) e.currentTarget.src = front;
                  }}
                  alt={shinyName(mine)}
                />
                <div className="ms-card">
                  <Balls
                    total={team.length}
                    down={mineDown}
                    label={localized('Seu time', 'Your team')}
                  />
                  <HpBar name={shinyName(mine)} value={frame.mineHp} />
                </div>
              </>
            )}
          </div>
          <p className="ms-dialog ms-dialog--battle" aria-live="polite">
            {frame ? frame.text : localized('Red quer batalhar!', 'Red wants to battle!')}
          </p>
          {!over && (
            <button type="button" className="ms-skip" onClick={() => setStep(frames.length + 1)}>
              <FastForward aria-hidden="true" />
              {localized('Pular', 'Skip')}
            </button>
          )}
        </section>
      )}

      {over && (
        <section className={`ms-end${won ? ' is-won' : ''}`} role="status">
          {won && <Crown className="ms-crown" aria-hidden="true" />}
          <h1>
            {won
              ? localized('Você venceu o Red!', 'You beat Red!')
              : localized('Red venceu.', 'Red won.')}
          </h1>
          <p>
            {won
              ? localized('Agora sim: Mestre Pokémon.', 'Now you really are a Pokémon Master.')
              : '…'}
          </p>
          <div className="ms-end-actions">
            <button type="button" className="tb-button" onClick={share}>
              {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
              {copied
                ? localized('Resultado copiado', 'Result copied')
                : localized('Compartilhar', 'Share')}
            </button>
            <Link to="/jogos/mestre-pokemon/" className="tb-button">
              {localized('Descer a montanha', 'Go down the mountain')}
            </Link>
          </div>
          {won &&
            trip.mode === 'hard' &&
            loadState<boolean>(arceusResultKey(trip.seed)) === null && (
              <button
                type="button"
                className="tb-button gm-silver-call ar-call"
                onClick={() => {
                  setLeaving(true);
                  window.setTimeout(
                    () => navigate('/jogos/mestre-pokemon/monte-prateado/arceus/'),
                    1400,
                  );
                }}
              >
                <Sparkles aria-hidden="true" />
                {localized('A montanha treme…', 'The mountain shakes…')}
              </button>
            )}
        </section>
      )}
      {leaving && <div className="ar-whiteout" aria-hidden="true" />}
    </div>
  );
}
