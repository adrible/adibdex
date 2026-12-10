import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Check, FastForward, KeyRound, Share2, Sparkles } from 'lucide-react';
import { localized } from '@/lib/language';
import { TypeBadge } from '@/components/TypeBadge';
import { TYPE_TRANSLATIONS } from '@/lib/pokeapi';
import {
  monName,
  shinySpriteUrl,
  spriteUrl,
  useGamesData,
  type GameMon,
} from '@/features/games/data';
import { loadState, saveState } from '@/features/games/daily';
import { LEAGUES, playerSpriteUrl, trainerSpriteUrl } from '@/features/games/career-data';
import {
  ARCEUS,
  DITTO,
  SILVER_KEY,
  arceusResultKey,
  silverResultKey,
  simulateArceus,
  type ArceusTurn,
  type SilverTrip,
} from '@/features/games/career';
import { MADNESS_PASSWORD, openMadness } from '@/features/games/madness';
import './teambuilder.css';
import './games.css';

/*
 * The secret end of Magnara in Hard: after Red falls on Mt. Silver the mountain shakes, Arceus
 * comes down, and Red stands beside you for a double battle against it. Reached only from the
 * button after beating Red in Hard; one try per journey, like Red.
 */

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
/** Your Ditto fights as Arceus, so it shows Arceus' sprite. */
const look = (id: number) => (id === DITTO ? ARCEUS : id);
const backSpriteUrl = (id: number, shiny: boolean) =>
  `${SPRITES}/back/${shiny ? 'shiny/' : ''}${id}.png`;
/** Arceus takes the look of its plate's type. */
const arceusSpriteUrl = (type?: string) =>
  `${SPRITES}/${ARCEUS}${type && type !== 'normal' ? `-${type}` : ''}.png`;

/** Each step of the battle, in milliseconds. */
const STEP = 1150;
/**
 * The intro: the mountain shakes after the battle, the light, Arceus in the dark, lit, its
 * judgment, Red at your side, his only words, the challenge.
 */
const INTRO = [1900, 1700, 1500, 1400, 3200, 2000, 1900, 1700];

type Phase = 'send' | 'plate' | 'hit' | 'strike' | 'faint' | 'speech';
interface Frame {
  turn: number;
  phase: Phase;
  mine: number;
  red: number | null;
  type?: string;
  mineHp: number;
  redHp: number;
  arceusHp: number;
  /** Arceus glows once its judgment begins (half its HP). */
  judging?: boolean;
  /** Who is moving on screen. */
  actor?: 'arceus' | 'allies' | 'mine' | 'red';
  text: string;
}

const typeName = (type: string) => TYPE_TRANSLATIONS[type] ?? type;
const effect = (hit: number) =>
  hit >= 2
    ? localized(' É super efetivo!', " It's super effective!")
    : hit < 1
      ? localized(' Não é muito efetivo…', " It's not very effective…")
      : '';

/** The battle, step by step, from the simulated turns. */
function framesOf(
  turns: ArceusTurn[],
  byId: Map<number, GameMon>,
  shinies: number[],
  redCount: number,
) {
  const name = (id: number | null, mine: boolean) => {
    const mon = id === null ? undefined : byId.get(id);
    const text = mon ? monName(mon) : '???';
    return mine && id !== null && shinies.includes(id) ? `${text} ✨` : text;
  };
  const frames: Frame[] = [];
  let mine = -1;
  let red: number | null = -1;
  let type = '';
  let hp = { mineHp: 1, redHp: 1, arceusHp: 1 };
  let redDown = 0;
  let judging = false;
  turns.forEach((turn, i) => {
    const base = { turn: i, mine: turn.mine, red: turn.red, type: turn.type, judging };
    if (turn.judging && !judging) {
      judging = true;
      base.judging = true;
      frames.push({
        ...base,
        ...hp,
        type: type || undefined,
        phase: 'speech',
        actor: 'arceus',
        text: localized(
          'Arceus brilha! O julgamento começa de verdade.',
          'Arceus glows! The judgment truly begins.',
        ),
      });
    }
    const sends: string[] = [];
    if (turn.mine !== mine) {
      sends.push(localized(`Vai, ${name(turn.mine, true)}!`, `Go, ${name(turn.mine, true)}!`));
      if (turn.mine === DITTO)
        sends.push(
          localized(
            `${name(turn.mine, true)} se transformou em Arceus!`,
            `${name(turn.mine, true)} transformed into Arceus!`,
          ),
        );
      hp = { ...hp, mineHp: 1 };
    }
    if (turn.red !== red && turn.red !== null) {
      sends.push(
        localized(`Red enviou ${name(turn.red, false)}!`, `Red sent out ${name(turn.red, false)}!`),
      );
      hp = { ...hp, redHp: 1 };
    }
    if (sends.length)
      frames.push({
        ...base,
        ...hp,
        type: type || undefined,
        phase: 'send',
        text: sends.join(' '),
      });
    if (turn.type !== type)
      frames.push({
        ...base,
        ...hp,
        phase: 'plate',
        actor: 'arceus',
        text: localized(
          `Arceus mudou para o tipo ${typeName(turn.type)}!`,
          `Arceus turned ${typeName(turn.type)} type!`,
        ),
      });
    const victim = turn.target === 'mine' ? name(turn.mine, true) : name(turn.red, false);
    hp = turn.target === 'mine' ? { ...hp, mineHp: turn.mineHp } : { ...hp, redHp: turn.redHp };
    frames.push({
      ...base,
      ...hp,
      phase: 'hit',
      actor: 'arceus',
      text: localized(`Arceus atacou ${victim}!`, `Arceus attacked ${victim}!`) + effect(turn.hit),
    });
    if (turn.arceusHp < hp.arceusHp) {
      // Whoever is still standing strikes back (one alone, or both together).
      const alone =
        turn.fainted === 'mine'
          ? name(turn.red, false)
          : turn.fainted === 'red' || turn.red === null
            ? name(turn.mine, true)
            : null;
      hp = { ...hp, arceusHp: turn.arceusHp };
      const best = Math.max(
        turn.fainted === 'mine' ? 0 : turn.mineHit,
        turn.fainted === 'red' ? 0 : turn.redHit,
      );
      const both = `${name(turn.mine, true)} ${localized('e', 'and')} ${name(turn.red, false)}`;
      frames.push({
        ...base,
        ...hp,
        phase: 'strike',
        actor: 'allies',
        text:
          (alone
            ? localized(`${alone} contra-ataca!`, `${alone} strikes back!`)
            : localized(`${both} contra-atacam!`, `${both} strike back!`)) + effect(best),
      });
    }
    if (turn.fainted)
      frames.push({
        ...base,
        ...hp,
        phase: 'faint',
        actor: turn.fainted,
        text:
          turn.fainted === 'mine'
            ? localized(`Seu ${victim} desmaiou!`, `Your ${victim} fainted!`)
            : localized(`${victim} de Red desmaiou!`, `Red's ${victim} fainted!`),
      });
    if (turn.fainted === 'red' && ++redDown === redCount)
      frames.push({
        ...base,
        ...hp,
        red: null,
        phase: 'speech',
        text: localized('Red: …Continue.', 'Red: …Keep going.'),
      });
    if (turn.arceusHp <= 0)
      frames.push({
        ...base,
        ...hp,
        phase: 'faint',
        actor: 'arceus',
        text: localized('Arceus caiu!', 'Arceus fell!'),
      });
    const last = i === turns.length - 1;
    if (last)
      frames.push({
        ...base,
        ...hp,
        phase: 'speech',
        actor: turn.arceusHp <= 0 ? undefined : 'arceus',
        text:
          turn.arceusHp <= 0
            ? localized('Arceus: Vocês são dignos.', 'Arceus: You are worthy.')
            : localized('Arceus: Ainda não.', 'Arceus: Not yet.'),
      });
    mine = turn.fainted === 'mine' ? -1 : turn.mine;
    red = turn.fainted === 'red' ? -1 : turn.red;
    type = turn.type;
  });
  return frames;
}

function HpBar({ name, value, big }: { name: string; value: number; big?: boolean }) {
  const tone = value > 0.5 ? 'is-high' : value > 0.2 ? 'is-mid' : 'is-low';
  return (
    <div className={`ms-hp${big ? ' ar-hp--boss' : ''}`}>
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

export default function ArceusPage() {
  const { data } = useGamesData();
  const trip = useMemo(() => loadState<SilverTrip>(SILVER_KEY), []);
  const shinies = useMemo(() => trip?.shinies ?? [], [trip]);
  const player = useMemo(() => loadState<{ sprite?: string }>('mestre:treinador'), []);
  const [intro, setIntro] = useState(0);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [redFailed, setRedFailed] = useState(false);

  const allowed =
    !!trip && trip.mode === 'hard' && loadState<boolean>(silverResultKey(trip.seed)) === true;
  const team = useMemo(
    () =>
      data && trip ? (trip.picks.map((id) => data.byId.get(id)).filter(Boolean) as GameMon[]) : [],
    [data, trip],
  );
  const fight = useMemo(
    () => (data && trip && allowed && team.length ? simulateArceus(data, team, trip.seed) : null),
    [data, trip, allowed, team],
  );
  const frames = useMemo(
    () =>
      fight && data
        ? framesOf(fight.turns, data.byId, shinies, LEAGUES.nacional.master!.team.length)
        : [],
    [fight, data, shinies],
  );

  const inBattle = intro >= INTRO.length;
  const over = inBattle && frames.length > 0 && step > frames.length;

  useEffect(() => {
    if (inBattle) return;
    const timer = window.setTimeout(() => setIntro((n) => n + 1), INTRO[intro]);
    return () => window.clearTimeout(timer);
  }, [intro, inBattle]);
  // Once the battle starts, Arceus has been faced: no second try on this journey.
  useEffect(() => {
    if (!inBattle || !fight || !trip) return;
    saveState(arceusResultKey(trip.seed), fight.won);
    // Beating Arceus opens the secret Madness challenge.
    if (fight.won) openMadness();
  }, [inBattle, fight, trip]);
  useEffect(() => {
    if (!inBattle || over || !frames.length) return;
    const timer = window.setTimeout(() => setStep((n) => n + 1), step === 0 ? 900 : STEP);
    return () => window.clearTimeout(timer);
  }, [inBattle, over, step, frames.length]);

  const red = LEAGUES.nacional.master!;
  if (!allowed) return <Navigate to="/jogos/mestre-pokemon/" replace />;

  const frame = step > 0 ? frames[Math.min(step, frames.length) - 1] : undefined;
  const mine = frame && data?.byId.get(frame.mine);
  const redMon = frame && frame.red !== null ? data?.byId.get(frame.red) : undefined;
  const settled = frame ? frames.slice(0, frames.indexOf(frame) + 1) : [];
  const mineDown = settled.filter((f) => f.phase === 'faint' && f.actor === 'mine').length;
  const redDown = settled.filter((f) => f.phase === 'faint' && f.actor === 'red').length;
  const won = !!fight?.won;
  const shinyName = (mon: GameMon) => `${monName(mon)}${shinies.includes(mon.id) ? ' ✨' : ''}`;
  const redSprite = redFailed ? spriteUrl(red.team[red.team.length - 1]) : trainerSpriteUrl(red);

  const share = async () => {
    const result = won
      ? localized('Venci o Arceus com o Red! ✨', 'I beat Arceus with Red! ✨')
      : localized('Arceus venceu…', 'Arceus won…');
    const text = `Mestre Pokémon HARD · ${localized('Monte Prateado', 'Mt. Silver')} 🏔️\n${result}\n${team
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

  const introText = [
    localized(
      'A batalha foi tão forte que o Monte Prateado começou a tremer…',
      'The battle was so fierce that Mt. Silver started to shake…',
    ),
    localized('Uma luz desce do céu.', 'A light comes down from the sky.'),
    '…',
    localized('Arceus, o criador, acordou.', 'Arceus, the creator, has awoken.'),
    localized(
      'Arceus: Dois humanos fortes demais. Provem que merecem esse poder.',
      'Arceus: Two humans far too strong. Prove you deserve this power.',
    ),
    localized('Red olha para você e ajeita o boné.', 'Red looks at you and adjusts his cap.'),
    localized('Red: …Juntos.', 'Red: …Together.'),
    localized('Arceus desafia vocês!', 'Arceus challenges you both!'),
  ][Math.min(intro, INTRO.length - 1)];

  return (
    <div
      className={`ms-page ar-page${inBattle ? ' is-battle' : ''}${intro < 2 && !inBattle ? ' is-shaking' : ''}`}
    >
      <div className="ms-snow" aria-hidden="true" />
      <Link to="/jogos/mestre-pokemon/" className="ms-back">
        <ArrowLeft aria-hidden="true" />
        {localized('Voltar', 'Back')}
      </Link>

      {!inBattle && (
        <button
          type="button"
          className="ms-intro ar-intro"
          onClick={() => setIntro(INTRO.length)}
          aria-label={localized('Pular a introdução', 'Skip the intro')}
        >
          <span className={`ar-beam${intro >= 1 ? ' is-on' : ''}`} aria-hidden="true" />
          <span className={`ar-god${intro >= 2 ? ' is-there' : ''}${intro >= 3 ? ' is-lit' : ''}`}>
            <img src={arceusSpriteUrl()} alt="" />
          </span>
          <span className={`ar-duo${intro >= 5 ? ' is-there' : ''}`} aria-hidden="true">
            <img
              src={playerSpriteUrl(player?.sprite ?? 'ethan')}
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.visibility = 'hidden';
              }}
            />
            <img
              src={redSprite}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setRedFailed(true)}
            />
          </span>
          <p className="ms-dialog" aria-live="polite">
            {introText}
          </p>
        </button>
      )}

      {inBattle && fight && (
        <section
          className="ms-arena ar-arena"
          aria-label={localized('Batalha contra Arceus', 'Battle against Arceus')}
        >
          <div className="ms-side ms-side--foe ar-boss">
            <div className="ms-card ar-boss-card">
              <HpBar name="Arceus" value={frame?.arceusHp ?? 1} big />
              {frame?.type && (
                <span className="ar-plate">
                  {localized('Tipo', 'Type')} <TypeBadge type={frame.type} />
                </span>
              )}
            </div>
            <img
              key={`arceus-${frame?.type ?? 'normal'}`}
              className={`ms-mon ar-god-mon${frame?.judging ? ' is-judging' : ''}${
                frame?.actor === 'arceus' && (frame.phase === 'hit' || frame.phase === 'plate')
                  ? ' is-hitting'
                  : ''
              }${frame?.phase === 'faint' && frame.actor === 'arceus' ? ' is-fainted' : ''}`}
              src={arceusSpriteUrl(frame?.type)}
              onError={(e) => {
                if (e.currentTarget.src !== arceusSpriteUrl())
                  e.currentTarget.src = arceusSpriteUrl();
              }}
              alt="Arceus"
            />
          </div>
          <div className="ar-allies">
            {mine && (
              <div className="ar-ally">
                <img
                  key={`mine-${mine.id}`}
                  className={`ms-mon ms-mon--back${
                    frame?.phase === 'strike' ? ' is-hitting' : ''
                  }${frame?.phase === 'faint' && frame.actor === 'mine' ? ' is-fainted' : ''}`}
                  src={backSpriteUrl(look(mine.id), shinies.includes(mine.id))}
                  onError={(e) => {
                    const front = shinies.includes(mine.id)
                      ? shinySpriteUrl(look(mine.id))
                      : spriteUrl(look(mine.id));
                    if (e.currentTarget.src !== front) e.currentTarget.src = front;
                  }}
                  alt={shinyName(mine)}
                />
                <div className="ms-card">
                  <span
                    className="ms-balls"
                    role="img"
                    aria-label={`${localized('Seu time', 'Your team')}: ${team.length - mineDown}/${team.length}`}
                  >
                    {team.map((m, i) => (
                      <i key={m.id} className={i < mineDown ? 'is-down' : undefined} />
                    ))}
                  </span>
                  <HpBar name={shinyName(mine)} value={frame?.mineHp ?? 1} />
                </div>
              </div>
            )}
            {redMon && (
              <div className="ar-ally ar-ally--red">
                <img
                  key={`red-${redMon.id}`}
                  className={`ms-mon ms-mon--back${frame?.phase === 'strike' ? ' is-hitting' : ''}${
                    frame?.phase === 'faint' && frame.actor === 'red' ? ' is-fainted' : ''
                  }`}
                  src={backSpriteUrl(redMon.id, false)}
                  onError={(e) => {
                    if (e.currentTarget.src !== spriteUrl(redMon.id))
                      e.currentTarget.src = spriteUrl(redMon.id);
                  }}
                  alt={monName(redMon)}
                />
                <div className="ms-card">
                  <span
                    className="ms-balls"
                    role="img"
                    aria-label={`${localized('Time do Red', "Red's team")}: ${red.team.length - redDown}/${red.team.length}`}
                  >
                    {red.team.map((id, i) => (
                      <i key={`${id}-${i}`} className={i < redDown ? 'is-down' : undefined} />
                    ))}
                  </span>
                  <HpBar name={`${monName(redMon)} (Red)`} value={frame?.redHp ?? 1} />
                </div>
              </div>
            )}
          </div>
          <p className="ms-dialog ms-dialog--battle" aria-live="polite">
            {frame ? frame.text : localized('Arceus desafia vocês!', 'Arceus challenges you both!')}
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
        <section className={`ms-end ar-end${won ? ' is-won' : ''}`} role="status">
          {won && <Sparkles className="ms-crown" aria-hidden="true" />}
          <h1>
            {won
              ? localized('Vocês venceram Arceus!', 'You two beat Arceus!')
              : localized('Arceus venceu.', 'Arceus won.')}
          </h1>
          <p>
            {won
              ? localized(
                  'Red acena com a cabeça. Nenhum treinador foi tão longe.',
                  'Red nods. No trainer has ever gone this far.',
                )
              : localized(
                  'Arceus sobe de volta ao céu. Red fica em silêncio ao seu lado.',
                  'Arceus rises back to the sky. Red stays silent beside you.',
                )}
          </p>
          {won && (
            <div className="gm-hard-unlock">
              <p>
                <KeyRound aria-hidden="true" />
                {localized(
                  'Um desafio secreto foi liberado: o Madness. Anote a senha: ',
                  'A secret challenge is open: Madness. Write down the password: ',
                )}
                <strong>{MADNESS_PASSWORD}</strong>
              </p>
              <small>
                {localized(
                  'Em outro aparelho, ou se limpar os dados do navegador, digite-a em "Tenho uma senha" no início do Mestre Pokémon para liberar o Madness de novo.',
                  'On another device, or if you clear the browser\'s data, type it in "I have a password" at the start of Mestre Pokémon to open Madness again.',
                )}
              </small>
            </div>
          )}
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
        </section>
      )}
    </div>
  );
}
