import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Crown,
  FastForward,
  KeyRound,
  Lock,
  Mountain,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { TypeBadge } from '@/components/TypeBadge';
import { BallTeam } from '@/components/games/BallTeam';
import { localized } from '@/lib/language';
import {
  REGION_LABELS,
  monName,
  shinySpriteUrl,
  spriteUrl,
  useGamesData,
  type GameMon,
} from '@/features/games/data';
import { loadState, saveState, seededRandom, shortDate, todayKey } from '@/features/games/daily';
import { REGION_COLORS } from '@/features/games/colors';
import {
  LEAGUES,
  PLAYER_SPRITES,
  badgeSpriteUrl,
  playerSpriteUrl,
  trainerSpriteUrl,
  type CareerRegion,
  type League,
  type Trainer,
} from '@/features/games/career-data';
import {
  DITTO,
  REROLLS,
  SILVER_KEY,
  silverResultKey,
  rerollsFor,
  TEAM_SIZE,
  rollShiny,
  careerPool,
  isMaster,
  journeyLeague,
  journeyMvp,
  journeyStats,
  offers,
  rateTeam,
  simulate,
  type Battle,
  type Mode,
  type SilverTrip,
} from '@/features/games/career';
import { hardLeague } from '@/features/games/career-hard';
import { bestTeam, compareReach, type BestTeam } from '@/features/games/best-team';
import {
  ROUNDS,
  isMadnessOpen,
  isMadnessPassword,
  madnessLeague,
  madnessOffers,
  madnessPool,
  openMadness,
  simulateMadness,
  type MadnessResult,
} from '@/features/games/madness';
import {
  HARD_ORDER,
  HARD_PASSWORDS,
  PERFECT_KEY,
  PERFECT_TEAM,
  hardPrevious,
  isPerfectPassword,
  isHardOpen,
  redeemPassword,
  unlockAfter,
} from '@/features/games/hard-progress';
import { scrollToGameTop } from '@/features/games/scroll';
import './teambuilder.css';
import './games.css';

const REGIONS: CareerRegion[] = [
  'kanto',
  'johto',
  'hoenn',
  'sinnoh',
  'unova',
  'kalos',
  'alola',
  'galar',
  'paldea',
  'nacional',
];

/** The starters of each region (legendaries of the mega region), on its card. */
const REGION_SPRITES: Record<CareerRegion, number[]> = {
  kanto: [1, 4, 7],
  johto: [152, 155, 158],
  hoenn: [252, 255, 258],
  sinnoh: [387, 390, 393],
  unova: [495, 498, 501],
  kalos: [650, 653, 656],
  alola: [722, 725, 728],
  galar: [810, 813, 816],
  paldea: [906, 909, 912],
  nacional: [150, 249, 384],
};

const regionName = (region: CareerRegion) =>
  region === 'nacional' ? 'Magnara' : REGION_LABELS[region];

interface Run {
  region: CareerRegion;
  /** The daily run (same offers for everyone) or a free one. */
  seed: string;
  daily: boolean;
  picks: number[];
  /** Picks that came shiny. */
  shinies?: number[];
  rerolls: number;
  /** Set once the journey starts. */
  started: boolean;
  /** Missing in journeys saved before the Hard mode: normal. */
  mode?: Mode;
  /** The secret Madness tournament (region: the mega region's draft). */
  madness?: boolean;
  /** Every option shown in each round (new options too), for the engine's team. */
  seen?: (number[] | null)[];
}

/** The run with this round's options noted as seen. */
function withSeen(run: Run, options: GameMon[]): Run {
  const seen = [...(run.seen ?? [])];
  const round = run.picks.length;
  seen[round] = [...new Set([...(seen[round] ?? []), ...options.map((m) => m.id)])];
  return { ...run, seen };
}

/**
 * The options of each round of a finished draft, from what was seen; journeys saved before
 * this was noted get the round's first options, plus the player's pick.
 */
function draftRounds(run: Run, pool: GameMon[], byId: Map<number, GameMon>) {
  return run.picks.map((pick, round) => {
    const ids =
      run.seen?.[round] ??
      (run.madness
        ? madnessOffers(pool, run.seed, round, run.picks.slice(0, round))
        : offers(pool, run.seed, round, 0, run.picks.slice(0, round))
      ).map((m) => m.id);
    return [...new Set([...ids, pick])].map((id) => byId.get(id)).filter(Boolean) as GameMon[];
  });
}

/** The engine's team: the best rating from the options the player saw. */
function useBestTeam(
  data: ReturnType<typeof useGamesData>['data'],
  run: Run | null,
  team: GameMon[],
): BestTeam | null {
  return useMemo(() => {
    if (!data || !run || team.length !== TEAM_SIZE) return null;
    // The special password's perfect team was not drafted.
    if (run.seen === undefined && run.picks.join() === PERFECT_TEAM.join()) return null;
    const pool = run.madness ? madnessPool(data) : careerPool(data, run.region);
    return bestTeam(draftRounds(run, pool, data.byId), team);
  }, [data, run, team]);
}

/** Today's challenge, one per region and mode (the normal key is the one from before Hard). */
const runKey = (day: string, region: CareerRegion, mode: Mode = 'normal', madness = false) =>
  madness ? `mestre:${day}:madness` : `mestre:${day}:${region}${mode === 'hard' ? ':hard' : ''}`;

/** The run's place: its region, or Madness. */
const runName = (run: Run) => (run.madness ? 'Madness' : regionName(run.region));

/** The rounds of the Madness tournament. */
const MADNESS_ROUNDS = [
  localized('Oitavas de final', 'Round of 16'),
  localized('Quartas de final', 'Quarterfinals'),
  localized('Semifinal', 'Semifinal'),
  localized('Final', 'Final'),
];

/** Sprites on the Madness card, once open. */
const MADNESS_SPRITES = [890, 10043, 10079];

/**
 * The journey in progress (draft or battles) and how much of it was on screen: leaving the
 * page and coming back picks it up where it was, instead of starting over.
 */
const CURRENT_KEY = 'mestre:atual';
interface Current {
  run: Run;
  shown: number;
}

type Speed = 'slow' | 'normal' | 'fast';
/** Time between battles on screen, in milliseconds. */
const SPEEDS: Record<Speed, number> = { slow: 2600, normal: 1500, fast: 600 };
const SPEED_LABELS: [Speed, string][] = [
  ['slow', localized('Lenta', 'Slow')],
  ['normal', 'Normal'],
  ['fast', localized('Rápida', 'Fast')],
];

/**
 * "E se o motor escolhesse?": the team the simulation would have built from the same options,
 * the rounds where it chose differently, and how the two teams compare in attributes.
 */
function BestTeamPanel({
  best,
  team,
  shinies,
}: {
  best: BestTeam;
  team: GameMon[];
  shinies?: number[];
}) {
  const same = best.team.every((m, i) => m.id === team[i].id);
  const number = (value: number) => value.toLocaleString(localized('pt-BR', 'en'));
  const total = (members: GameMon[]) => members.reduce((sum, m) => sum + m.bst, 0);
  const signed = (gap: number) =>
    gap > 0 ? `+${number(gap)}` : gap < 0 ? `−${number(-gap)}` : '=';
  const gapClass = (gap: number) => (gap > 0 ? 'is-up' : gap < 0 ? 'is-down' : undefined);
  const mine = rateTeam(team);
  const engine = rateTeam(best.team);
  /** The same bars as the team rating, one for each team. */
  const stats: [string, number, number][] = [
    [localized('Nota do time', 'Team rating'), mine.total, engine.total],
    [localized('Força', 'Power'), mine.power, engine.power],
    [localized('Cobertura', 'Coverage'), mine.coverage, engine.coverage],
    [localized('Defesa', 'Defense'), mine.defense, engine.defense],
  ];
  const bst = total(best.team) - total(team);
  return (
    <section className="tb-panel gm-best" aria-live="polite">
      <h3>{localized('E se o motor escolhesse?', 'What if the engine picked?')}</h3>
      <>
        <p className="tb-note">
          {same
            ? localized(
                'Você escolheu igual ao motor: com essas opções, não dava para montar um time melhor.',
                'You picked just like the engine: with these options, there was no better team.',
              )
            : localized(
                'Com as mesmas opções de cada rodada, este seria o time do motor. As escolhas diferentes das suas estão marcadas.',
                'With the same options in each round, this would be the engine’s team. Picks different from yours are marked.',
              )}
        </p>
        {!same && (
          <BallTeam
            team={best.team}
            size={TEAM_SIZE}
            label={localized('Time do motor', 'Engine’s team')}
            shiny={shinies}
            marked={best.team.filter((m, i) => m.id !== team[i].id).map((m) => m.id)}
            small
          />
        )}
        {!same && (
          <div className="gm-best-stats">
            <p className="gm-best-bst">
              {localized('Atributos base (soma)', 'Base stats (sum)')}: <b>{number(total(team))}</b>{' '}
              {localized('seu time', 'your team')} · <b>{number(total(best.team))}</b>{' '}
              {localized('motor', 'engine')} <span className={gapClass(bst)}>({signed(bst)})</span>
            </p>
            {stats.map(([label, a, b]) => (
              <div key={label} className="gm-best-stat">
                <h4>
                  {label} <span className={gapClass(b - a)}>{signed(b - a)}</span>
                </h4>
                <Meter label={localized('Seu time', 'Your team')} value={a} />
                <Meter label={localized('Motor', 'Engine')} value={b} />
              </div>
            ))}
          </div>
        )}
        <small className="gm-best-note">
          {localized(
            'O motor escolhe a maior nota do time possível com as opções que você viu; no empate, a maior soma de atributos base.',
            'The engine picks the highest team rating possible with the options you saw; on a tie, the highest base stat sum.',
          )}
        </small>
      </>
    </section>
  );
}

/**
 * At the end of the journey: how far the engine's team (the one in "E se o motor escolhesse?")
 * would have gone through the same league, next to the player's team.
 */
function EngineJourney({
  same,
  engine,
  mine,
  champion,
  league,
}: {
  same: boolean;
  engine: Battle[];
  mine: Battle[];
  /** Madness only: the engine's team won the tournament. */
  champion?: boolean;
  league: League;
}) {
  const last = engine[engine.length - 1];
  if (!last) return null;
  const madness = last.stage === 'madness';
  const master = madness ? Boolean(champion) : last.stage === 'champion' && last.won;
  const where =
    last.stage === 'gym'
      ? localized(
          `Ginásio ${last.index + 1}/${league.gyms.length}`,
          `Gym ${last.index + 1}/${league.gyms.length}`,
        )
      : last.stage === 'elite'
        ? `${league.eliteTitle} ${last.index + 1}/${league.elite.length}`
        : last.stage === 'madness'
          ? MADNESS_ROUNDS[last.index]
          : localized('Campeão', 'Champion');
  const outcome = master
    ? madness
      ? localized('venceria o Madness! 🏆', 'would have won Madness! 🏆')
      : league.master
        ? localized('viraria Campeão! 🏆', 'would have become Champion! 🏆')
        : localized('viraria Mestre Pokémon! 👑', 'would have become a Pokémon Master! 👑')
    : madness
      ? localized(
          `cairia para ${last.trainer.name} (${where}).`,
          `would have fallen to ${last.trainer.name} (${where}).`,
        )
      : localized(
          `pararia em ${last.trainer.name} (${where}).`,
          `would have stopped at ${last.trainer.name} (${where}).`,
        );
  const reach = compareReach(engine, mine);
  return (
    <div className={`gm-engine-journey${master ? ' is-master' : ''}`}>
      <h3>{localized('E o time do motor?', 'And the engine’s team?')}</h3>
      {same ? (
        <p>
          {localized(
            'Você montou o mesmo time do motor, então ele chegaria exatamente aonde você chegou.',
            'You built the engine’s very team, so it would have gone exactly as far as you did.',
          )}
        </p>
      ) : (
        <>
          <p>
            {localized(
              'Na mesma jornada, o time do motor',
              'On the same journey, the engine’s team',
            )}{' '}
            <strong>{outcome}</strong>
          </p>
          <p className="gm-engine-journey-gap">
            {reach > 0
              ? localized('Foi mais longe que o seu time.', 'It went further than your team.')
              : reach < 0
                ? localized(
                    'Seu time foi mais longe: a nota ajuda, mas cada batalha também tem um pouco de sorte.',
                    'Your team went further: the rating helps, but every battle has some luck too.',
                  )
                : localized(
                    'Chegou ao mesmo ponto que o seu time.',
                    'It reached the same point as your team.',
                  )}
          </p>
        </>
      )}
    </div>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="gm-rating-row">
      <span>{label}</span>
      <div className="gm-meter" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </div>
      <strong>{value}</strong>
    </div>
  );
}

function stageLabel(battle: Battle, gyms: number, eliteTitle: string) {
  if (battle.stage === 'gym')
    return localized(`Ginásio ${battle.index + 1}/${gyms}`, `Gym ${battle.index + 1}/${gyms}`);
  if (battle.stage === 'elite') return eliteTitle;
  if (battle.stage === 'master') return localized('Monte Prateado', 'Mt. Silver');
  if (battle.stage === 'madness') return `Madness · ${MADNESS_ROUNDS[battle.index]}`;
  return localized('Campeão', 'Champion');
}

/** The trainer's sprite (from Pokémon Showdown); their best Pokémon if it can't load. */
function TrainerPortrait({ trainer, ace }: { trainer: Trainer; ace?: GameMon }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="gm-battle-emblem" aria-hidden="true">
      {!failed ? (
        <img
          className="gm-trainer"
          src={trainerSpriteUrl(trainer)}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        ace && <img src={spriteUrl(ace.id)} alt="" />
      )}
    </span>
  );
}

/** One battle of the journey, with its duels. */
function BattleRow({
  battle,
  region,
  gyms,
  eliteTitle,
  byId,
  shinies = [],
}: {
  battle: Battle;
  region: CareerRegion;
  gyms: number;
  eliteTitle: string;
  byId: Map<number, GameMon>;
  /** The team's shiny members, shown shiny here too. */
  shinies?: number[];
}) {
  const teamSprite = (id: number) => (shinies.includes(id) ? shinySpriteUrl(id) : spriteUrl(id));
  const teamName = (mon: GameMon) => `${monName(mon)}${shinies.includes(mon.id) ? ' ✨' : ''}`;
  const [open, setOpen] = useState(false);
  const ace = byId.get(battle.trainer.team[battle.trainer.team.length - 1]);
  const badgeUrl =
    battle.stage === 'gym' ? badgeSpriteUrl(region, battle.index, battle.trainer.type) : null;
  const mvp = battle.mvp ? byId.get(battle.mvp) : undefined;
  // Opponents are sent in order: the first ones knocked out are greyed.
  const knockouts = battle.duels.filter((d) => d.won).length;
  const color = battle.trainer.type ? `var(--type-${battle.trainer.type})` : '45 90% 48%';
  return (
    <li
      className={`gm-battle${battle.won ? ' is-won' : ' is-lost'} gm-battle--${battle.stage}`}
      style={{ '--cond': color } as CSSProperties}
    >
      <span className="gm-battle-portrait">
        <TrainerPortrait trainer={battle.trainer} ace={ace} />
        {(battle.stage === 'champion' ||
          (battle.stage === 'madness' && battle.index === ROUNDS - 1)) && (
          <Crown className="gm-battle-crown" aria-hidden="true" />
        )}
      </span>
      <div className="gm-battle-body">
        <p className="gm-battle-stage">{stageLabel(battle, gyms, eliteTitle)}</p>
        <p className="gm-battle-name">
          {battle.trainer.name}
          {battle.trainer.type && <TypeBadge type={battle.trainer.type} />}
        </p>
        <ol
          className="gm-battle-team"
          aria-label={localized('Time do adversário', "Opponent's team")}
        >
          {battle.trainer.team.map((id, i) => {
            const mon = byId.get(id);
            if (!mon) return null;
            const beaten = i < knockouts;
            return (
              <li key={i} className={beaten ? 'is-beaten' : undefined} title={monName(mon)}>
                <img src={spriteUrl(id)} alt={monName(mon)} loading="lazy" />
              </li>
            );
          })}
        </ol>
        <p className="gm-battle-result">
          {battle.won ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
          {battle.won && battle.stage === 'gym' && badgeUrl && (
            <img
              className={`gm-battle-badge${region === 'alola' ? ' is-pixel' : ''}`}
              src={badgeUrl}
              alt=""
              loading="lazy"
            />
          )}
          {battle.won
            ? battle.trainer.badge
              ? localized(`Venceu · ${battle.trainer.badge}`, `Won · ${battle.trainer.badge}`)
              : localized('Venceu', 'Won')
            : localized('Perdeu', 'Lost')}
          {mvp && battle.won && (
            <span className="gm-battle-mvp">
              MVP: <img src={teamSprite(mvp.id)} alt="" />
              {teamName(mvp)}
            </span>
          )}
        </p>
        <button
          type="button"
          className="gm-link-button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open
            ? localized('Esconder a batalha', 'Hide the battle')
            : localized('Ver a batalha', 'See the battle')}
        </button>
        {open && (
          <ol className="gm-duels">
            {battle.duels.map((duel, i) => {
              const mine = byId.get(duel.mine);
              const theirs = byId.get(duel.theirs);
              if (!mine || !theirs) return null;
              const [winner, loser] = duel.won ? [mine, theirs] : [theirs, mine];
              const form = duel.form ? byId.get(duel.form) : undefined;
              const hit =
                duel.hit >= 2
                  ? localized('super efetivo', 'super effective')
                  : duel.hit < 1
                    ? localized('pouco efetivo', 'not very effective')
                    : null;
              return (
                <li key={i} className={duel.won ? 'is-won' : 'is-lost'}>
                  <img src={duel.won ? teamSprite(winner.id) : spriteUrl(winner.id)} alt="" />
                  <span>
                    {duel.won
                      ? localized(
                          `Seu ${teamName(winner)} derrotou ${monName(loser)}`,
                          `Your ${teamName(winner)} defeated ${monName(loser)}`,
                        )
                      : localized(
                          `${monName(winner)} derrotou seu ${teamName(loser)}`,
                          `${monName(winner)} defeated your ${teamName(loser)}`,
                        )}
                    {form && (
                      <small>
                        {' '}
                        ·{' '}
                        {localized(
                          `transformado em ${monName(form)}`,
                          `transformed into ${monName(form)}`,
                        )}
                      </small>
                    )}
                    {hit && <small> · {hit}</small>}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </li>
  );
}

/** A trainer's small Showdown sprite in the bracket; left out if it can't load. */
function BracketSprite({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      className="gm-bk-sprite"
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

/**
 * The Madness bracket, drawn like a tournament chart: a column per round, lines joining each
 * pair of matches to the next one, and the champion at the end. Rounds fill in as the player's
 * battles show up; the rest stays blank until then.
 */
function MadnessBracket({
  result,
  revealed,
  player,
  playerSprite,
}: {
  result: MadnessResult;
  revealed: number;
  player: string;
  /** The player's own trainer sprite. */
  playerSprite: string;
}) {
  const slot = (trainer: Trainer | null | undefined, state: string, key: number) => (
    <span key={key} className={`gm-bk-slot ${state}${trainer === null ? ' is-player' : ''}`}>
      {trainer !== undefined && (
        <BracketSprite src={trainer ? trainerSpriteUrl(trainer) : playerSpriteUrl(playerSprite)} />
      )}
      {trainer === undefined ? '' : (trainer?.name ?? player)}
    </span>
  );
  const match = (round: number, index: number) => {
    const m = round < revealed ? result.rounds[round][index] : undefined;
    return (
      <div key={index} className="gm-bk-match">
        {[m?.a, m?.b].map((trainer, k) =>
          slot(
            m ? trainer : undefined,
            !m ? 'is-empty' : trainer === m.winner ? 'is-winner' : 'is-out',
            k,
          ),
        )}
      </div>
    );
  };
  const final = revealed >= ROUNDS ? result.rounds[ROUNDS - 1][0] : undefined;
  return (
    <section className="tb-panel gm-bracket" aria-label={localized('Chave do torneio', 'Bracket')}>
      <h3>{localized('Chave do Madness', 'Madness bracket')}</h3>
      <div className="gm-bk" tabIndex={0}>
        {MADNESS_ROUNDS.map((title, round) => {
          const count = 8 >> round;
          const pairs = Math.max(1, count / 2);
          return (
            <div key={round} className="gm-bk-col">
              <p className="gm-bk-title">{title}</p>
              <div className="gm-bk-games">
                {Array.from({ length: pairs }, (_, p) => (
                  <div key={p} className={`gm-bk-pair${count === 1 ? ' is-single' : ''}`}>
                    {count === 1 ? match(round, 0) : [match(round, 2 * p), match(round, 2 * p + 1)]}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <div className="gm-bk-col gm-bk-col--champion">
          <p className="gm-bk-title">{localized('Campeão', 'Champion')}</p>
          <div className="gm-bk-games">
            <div className="gm-bk-pair is-single">
              <div className="gm-bk-match gm-bk-champion">
                <Trophy aria-hidden="true" />
                {slot(final ? final.winner : undefined, final ? 'is-winner' : 'is-empty', 0)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface Player {
  name: string;
  sprite: string;
}
const PLAYER_KEY = 'mestre:treinador';
const DEFAULT_PLAYER: Player = { name: '', sprite: PLAYER_SPRITES[0] };
const playerName = (player: Player) => player.name.trim() || localized('Treinador', 'Trainer');

/** Name and look of the player, shown on the trainer card at the end. */
function PlayerPicker({ player, onChange }: { player: Player; onChange: (p: Player) => void }) {
  /** Avatars that could not load are left out. */
  const [broken, setBroken] = useState<string[]>([]);
  return (
    <div className="tb-panel gm-player">
      <label className="gm-player-name">
        <span>{localized('Seu nome', 'Your name')}</span>
        <input
          type="text"
          value={player.name}
          maxLength={14}
          placeholder={localized('Treinador', 'Trainer')}
          onChange={(e) => onChange({ ...player, name: e.target.value })}
        />
      </label>
      <div
        className="gm-player-sprites"
        role="radiogroup"
        aria-label={localized('Seu treinador', 'Your trainer')}
      >
        {PLAYER_SPRITES.filter((sprite) => !broken.includes(sprite)).map((sprite) => (
          <button
            key={sprite}
            type="button"
            role="radio"
            aria-checked={player.sprite === sprite}
            aria-label={sprite}
            onClick={() => onChange({ ...player, sprite })}
          >
            <img
              src={playerSpriteUrl(sprite)}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setBroken((list) => [...list, sprite])}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/** A trainer ID, as on the games' trainer cards: five digits from the journey's seed. */
const trainerId = (seed: string) =>
  String(Math.floor(seededRandom(`id:${seed}`)() * 100000)).padStart(5, '0');

/** One badge of the case: the real one (PokéAPI) or, where there is none, one drawn in CSS. */
function CaseBadge({
  region,
  index,
  gym,
  won,
}: {
  region: CareerRegion;
  index: number;
  gym: Trainer;
  won: boolean;
}) {
  const url = badgeSpriteUrl(region, index, gym.type);
  const [failed, setFailed] = useState(false);
  const label = `${gym.badge ?? gym.name}${won ? '' : localized(' (faltou)', ' (missing)')}`;
  return (
    <li className={won ? 'is-won' : undefined} title={label} aria-label={label}>
      {url && !failed ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          className={region === 'alola' ? 'is-pixel' : undefined}
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className={`gm-tc-gem gm-tc-gem--${index % 6}`}
          style={{ '--cond': `var(--type-${gym.type})` } as CSSProperties}
          aria-hidden="true"
        />
      )}
    </li>
  );
}

/**
 * The trainer card at the end, after the classic (legacy) trainer cards: red card, the team in
 * six white boxes with each one's knockouts, the trainer beside it, and the badges below.
 */
function JourneyCard({
  player,
  title,
  progress,
  crowned,
  mode,
  region,
  seed,
  gyms,
  team,
  battles,
  shinies = [],
  mvp,
  place,
}: {
  player: Player;
  title: string;
  /** Where the journey was (region, or Madness). */
  place: string;
  /** How far into the league, when the journey got there. */
  progress?: string;
  crowned: boolean;
  mode: string;
  region: CareerRegion;
  seed: string;
  gyms: Trainer[];
  team: GameMon[];
  battles: Battle[];
  shinies?: number[];
  mvp?: number;
}) {
  const [failed, setFailed] = useState(false);
  const stats = journeyStats(team, battles);
  const byId = new Map(team.map((m) => [m.id, m]));
  const badges = battles.filter((b) => b.stage === 'gym' && b.won).length;
  const sum = (key: 'knockouts' | 'faints') => stats.reduce((total, row) => total + row[key], 0);
  const wins = battles.filter((b) => b.won).length;
  return (
    <section className="gm-tc" aria-label={localized('Ficha de treinador', 'Trainer card')}>
      <div className="gm-tc-card">
        <header className="gm-tc-head">
          <span className="gm-tc-title">{localized('Ficha de treinador', "Trainer's card")}</span>
          <span className="gm-tc-name">{playerName(player)}</span>
        </header>
        <p className="gm-tc-ribbon">
          {crowned && <Crown className="gm-tc-crown" aria-hidden="true" />}
          <strong>{title}</strong>
          <span>
            {place}
            {progress && ` · ${progress}`} · {localized('ID nº', 'IDNo.')}
            {trainerId(seed)}
          </span>
        </p>
        <div className="gm-tc-main">
          <ol className="gm-tc-team" aria-label={localized('Time', 'Team')}>
            {stats.map((row) => {
              const mon = byId.get(row.id)!;
              const shiny = shinies.includes(row.id);
              const name = `${monName(mon)}${shiny ? ' ✨' : ''}`;
              return (
                <li
                  key={row.id}
                  className={row.id === mvp ? 'is-mvp' : undefined}
                  title={`${name}: ${row.knockouts} KO, ${row.faints} ${localized('desmaios', 'faints')}`}
                >
                  <img src={shiny ? shinySpriteUrl(row.id) : spriteUrl(row.id)} alt={name} />
                  {row.id === mvp && <span className="gm-tc-mvp">MVP</span>}
                  <small>{row.knockouts} KO</small>
                </li>
              );
            })}
          </ol>
          <span className="gm-tc-trainer" aria-hidden="true">
            <img
              src={failed ? spriteUrl(25) : playerSpriteUrl(player.sprite)}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
            />
          </span>
        </div>
        <p className="gm-tc-stats">
          <span>
            <b>{wins}</b> {localized('vitórias', 'wins')}
          </span>
          <span>
            <b>{sum('knockouts')}</b> {localized('nocautes', 'KOs')}
          </span>
          <span>
            <b>{sum('faints')}</b> {localized('desmaios', 'faints')}
          </span>
          <span>
            {localized('nota', 'rating')} <b>{rateTeam(team).total}</b>
          </span>
        </p>
        {gyms.length > 0 && (
          <div className="gm-tc-badges">
            <span className="gm-tc-badges-label">
              {localized('Insígnias', 'Badges')} {badges}/{gyms.length}
            </span>
            <ol className={gyms.length > 9 ? 'is-many' : undefined}>
              {gyms.map((gym, i) => (
                <CaseBadge key={i} region={region} index={i} gym={gym} won={i < badges} />
              ))}
            </ol>
          </div>
        )}
        <footer className="gm-tc-foot">
          <span>{mode}</span>
          <span>adibdex.com</span>
        </footer>
      </div>
    </section>
  );
}

export default function CareerPage() {
  const { data, isError } = useGamesData();
  const day = todayKey();
  const [current] = useState(() => loadState<Current>(CURRENT_KEY));
  const [region, setRegion] = useState<CareerRegion>(current?.run.region ?? 'kanto');
  const [mode, setMode] = useState<Mode>(current?.run.mode ?? 'normal');
  /** The Madness card is the one chosen (instead of a region). */
  const [madnessPicked, setMadnessPicked] = useState(current?.run.madness === true);
  /** Bumped when Hard progress changes, so the locks are read again. */
  const [, setProgress] = useState(0);
  const [password, setPassword] = useState('');
  const [passwordNote, setPasswordNote] = useState<string | null>(null);
  const [player, setPlayer] = useState<Player>(() => ({
    ...DEFAULT_PLAYER,
    ...loadState<Player>(PLAYER_KEY),
  }));
  useEffect(() => {
    saveState(PLAYER_KEY, player);
  }, [player]);
  const [run, setRun] = useState<Run | null>(current?.run ?? null);
  /** How many battles of the journey are on screen (they appear one by one). */
  const [shown, setShown] = useState(current?.shown ?? 0);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  /** The screen goes dark before Mt. Silver. */
  const [leaving, setLeaving] = useState(false);
  /** A pick that just came shiny, celebrated for a moment. */
  const [shinyFound, setShinyFound] = useState<number | null>(null);
  useEffect(() => {
    if (shinyFound === null) return;
    const timer = window.setTimeout(() => setShinyFound(null), 3500);
    return () => window.clearTimeout(timer);
  }, [shinyFound]);
  const [speed, setSpeed] = useState<Speed>(() => loadState<Speed>('mestre:speed') ?? 'normal');
  useEffect(() => {
    saveState('mestre:speed', speed);
  }, [speed]);
  /** Auto: battles follow one another at the chosen speed; off: one per tap. */
  const [auto, setAuto] = useState(() => loadState<boolean>('mestre:auto') ?? true);
  useEffect(() => {
    saveState('mestre:auto', auto);
  }, [auto]);

  useEffect(() => {
    if (run?.daily) saveState(runKey(day, run.region, run.mode, run.madness), run);
  }, [run, day]);
  useEffect(() => {
    saveState(CURRENT_KEY, run ? { run, shown } : null);
  }, [run, shown]);

  const team = useMemo(
    () =>
      data && run ? (run.picks.map((id) => data.byId.get(id)).filter(Boolean) as GameMon[]) : [],
    [data, run],
  );
  const tournament = useMemo<MadnessResult | null>(
    () => (data && run?.started && run.madness ? simulateMadness(data, team, run.seed) : null),
    [data, run, team],
  );
  const battles = useMemo(
    () =>
      tournament
        ? tournament.battles
        : data && run?.started
          ? simulate(data, team, run.region, run.seed, run.mode)
          : [],
    [data, run, team, tournament],
  );

  const best = useBestTeam(data, run, team);
  /** The engine's team through the same journey, for the end screen. */
  const engineJourney = useMemo(() => {
    if (!data || !run?.started || !best) return null;
    if (run.madness) {
      const result = simulateMadness(data, best.team, run.seed);
      return { battles: result.battles, champion: result.champion };
    }
    return { battles: simulate(data, best.team, run.region, run.seed, run.mode) };
  }, [data, run, best]);

  // A new journey (or a change of region) brings the game's top back to the top of the screen.
  const [returning, setReturning] = useState(false);
  /**
   * Starting a journey, or coming back to the page in the middle of one, brings the game's title
   * to the top of the screen.
   */
  const pageRef = useRef<HTMLDivElement>(null);
  const [entering, setEntering] = useState(() => Boolean(current?.run));
  useLayoutEffect(() => {
    if (!entering || !run || !data || !pageRef.current) return;
    setEntering(false);
    const top = pageRef.current.getBoundingClientRect().top;
    window.scrollTo({ top: Math.max(0, window.scrollY + top - 8), behavior: 'instant' });
  }, [entering, run, data]);
  const backToStart = () => {
    setRun(null);
    setReturning(true);
  };
  useLayoutEffect(() => {
    if (!returning || run || !data) return;
    setReturning(false);
    scrollToGameTop();
  }, [returning, run, data]);

  // Becoming Master in Hard opens the next region.
  const hardMaster =
    run?.mode === 'hard' && !run.madness && isMaster(battles) && shown >= battles.length;
  useEffect(() => {
    if (hardMaster && run && unlockAfter(run.region)) setProgress((n) => n + 1);
  }, [hardMaster, run]);

  // Reveal the journey one battle at a time.
  useEffect(() => {
    if (!run?.started || shown >= battles.length || (!auto && shown > 0)) return;
    const timer = window.setTimeout(
      () => setShown((n) => n + 1),
      shown === 0 ? 300 : SPEEDS[speed],
    );
    return () => window.clearTimeout(timer);
  }, [run?.started, shown, battles.length, speed, auto]);

  // The newest battle scrolls into view, so the screen follows the journey; not after coming
  // back to the page in the middle of one, which stays at the top.
  const journeyRef = useRef<HTMLOListElement>(null);
  const following = useRef(!current?.run.started);
  useEffect(() => {
    if (!following.current || shown < 2 || shown > battles.length) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    journeyRef.current?.lastElementChild?.scrollIntoView?.({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [shown, battles.length]);

  if (isError)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page">
          <p>{localized('Não foi possível carregar o jogo.', 'Could not load the game.')}</p>
        </div>
      </PokedexFrame>
    );
  if (!data)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );

  const league = run?.madness
    ? madnessLeague(tournament ?? { rounds: [], battles: [], champion: false })
    : run
      ? journeyLeague(data, run.region, run.seed, run.mode ?? 'normal')
      : mode === 'hard'
        ? hardLeague(region, LEAGUES[region], data)
        : LEAGUES[region];
  const pool = run?.madness ? madnessPool(data) : careerPool(data, run?.region ?? region);
  const options =
    run && run.picks.length < TEAM_SIZE
      ? run.madness
        ? madnessOffers(pool, run.seed, run.picks.length, run.picks)
        : offers(pool, run.seed, run.picks.length, REROLLS - run.rerolls, run.picks)
      : [];
  const rating = rateTeam(team);
  const master = tournament ? tournament.champion : isMaster(battles);
  const madnessOpen = isMadnessOpen();
  const finished = run?.started && shown >= battles.length;
  const badges = battles.filter((b) => b.stage === 'gym' && b.won).length;
  const lastBattle = battles[battles.length - 1];
  /** Red, once faced after this journey: no going back up the mountain. */
  const silverDone = run ? loadState<boolean>(silverResultKey(run.seed)) : null;
  const mvp = journeyMvp(battles);
  /** In Hard, the region that becoming Master here opens. */
  const nextHard = run ? HARD_ORDER[HARD_ORDER.indexOf(run.region) + 1] : undefined;
  const mvpMon = mvp ? data.byId.get(mvp.id) : undefined;
  const mvpName = mvpMon
    ? `${monName(mvpMon)}${run?.shinies?.includes(mvpMon.id) ? ' ✨' : ''}`
    : '';

  const start = (daily: boolean) => {
    const madness = madnessPicked;
    if (madness ? !madnessOpen : mode === 'hard' && !isHardOpen(region)) return;
    setEntering(true);
    following.current = true;
    const saved = daily ? loadState<Run>(runKey(day, region, mode, madness)) : null;
    if (saved) {
      // Today's challenge goes on where it stopped; a journey already seen shows up whole.
      setRun(saved);
      setShown(saved.started ? Number.MAX_SAFE_INTEGER : 0);
      return;
    }
    setShown(0);
    // The special password: a perfect team for the next free journey, used once.
    const perfect = !daily && loadState<boolean>(PERFECT_KEY) === true;
    if (perfect) saveState(PERFECT_KEY, null);
    if (madness) {
      setRun({
        region: 'nacional',
        seed: `madness:${daily ? day : Math.random().toString(36).slice(2, 10)}`,
        daily,
        picks: perfect ? PERFECT_TEAM : [],
        rerolls: 0,
        started: false,
        madness: true,
      });
      return;
    }
    setRun({
      region,
      seed: `${mode === 'hard' ? 'hard:' : ''}${
        daily ? `${day}:${region}` : Math.random().toString(36).slice(2, 10)
      }`,
      daily,
      picks: perfect ? PERFECT_TEAM : [],
      rerolls: rerollsFor(region, mode),
      started: false,
      mode,
    });
  };

  const tryPassword = async () => {
    if (isMadnessPassword(password)) {
      openMadness();
      setPassword('');
      setProgress((n) => n + 1);
      setPasswordNote(
        localized(
          'Senha aceita: um desafio secreto foi liberado…',
          'Password accepted: a secret challenge is open…',
        ),
      );
      return;
    }
    if (await isPerfectPassword(password)) {
      saveState(PERFECT_KEY, true);
      setPassword('');
      setPasswordNote(
        localized(
          'Senha especial! A próxima jornada livre começa com um time perfeito.',
          'Special password! Your next free journey starts with a perfect team.',
        ),
      );
      return;
    }
    const opened = redeemPassword(password);
    setPasswordNote(
      opened
        ? localized(
            `Senha aceita: ${regionName(opened)} liberada no Hard.`,
            `Password accepted: ${regionName(opened)} unlocked in Hard.`,
          )
        : localized('Senha não reconhecida.', 'Password not recognized.'),
    );
    if (opened) {
      setPassword('');
      setProgress((n) => n + 1);
    }
  };

  const share = async () => {
    if (!run || !lastBattle) return;
    const reached = tournament ? MADNESS_ROUNDS[battles.length - 1] : '';
    const line = tournament
      ? master
        ? localized('venceu o Madness! 🏆🔥', 'won Madness! 🏆🔥')
        : localized(
            `caiu para ${lastBattle.trainer.name} (${reached})`,
            `fell to ${lastBattle.trainer.name} (${reached})`,
          )
      : master
        ? league.master
          ? localized('virou Campeão! 🏆', 'became Champion! 🏆')
          : localized('virou Mestre Pokémon! 👑', 'became Pokémon Master! 👑')
        : localized(
            `parou em ${lastBattle.trainer.name} (${badges}/${league.gyms.length} insígnias)`,
            `stopped at ${lastBattle.trainer.name} (${badges}/${league.gyms.length} badges)`,
          );
    const text = `Mestre Pokémon${run.madness ? '' : run.mode === 'hard' ? ' HARD' : ''} · ${runName(run)} ${run.daily ? shortDate(day) : ''}\n${localized('Meu time', 'My team')} (${rating.total}/100) ${line}\n${team.map((m) => `${monName(m)}${run.shinies?.includes(m.id) ? ' ✨' : ''}`).join(', ')}${mvp ? `\nMVP: ${mvpName} (${mvp.knockouts} ${mvp.knockouts === 1 ? localized('nocaute', 'KO') : localized('nocautes', 'KOs')})` : ''}\nadibdex.com/jogos/mestre-pokemon`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o resultado:', 'Copy the result:'), text);
    }
  };

  /** Auto or one battle per tap, and the speed of auto: chosen before or during the journey. */
  const controls = (
    <>
      <div className="tb-setting">
        <span id="gm-auto">{localized('Batalhas', 'Battles')}</span>
        <div className="tb-segmented" role="radiogroup" aria-labelledby="gm-auto">
          <button type="button" role="radio" aria-checked={auto} onClick={() => setAuto(true)}>
            Auto
          </button>
          <button type="button" role="radio" aria-checked={!auto} onClick={() => setAuto(false)}>
            {localized('Uma por vez', 'One at a time')}
          </button>
        </div>
      </div>
      {auto && (
        <div className="tb-setting">
          <span id="gm-speed">{localized('Velocidade', 'Speed')}</span>
          <div className="tb-segmented" role="radiogroup" aria-labelledby="gm-speed">
            {SPEED_LABELS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={speed === value}
                onClick={() => setSpeed(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <PokedexFrame>
      <div className="tb-page gm-page" ref={pageRef}>
        <GameHeader
          game="mestre"
          title="Mestre Pokémon"
          tagline={localized(
            'Será que você consegue virar um Mestre Pokémon?',
            'Can you become a Pokémon Master?',
          )}
          aside={shortDate(day)}
        />

        {!run && (
          <section className="gm-career-start">
            <p className="tb-note">
              {localized(
                `Escolha a região. Em ${TEAM_SIZE} rodadas aparecem 3 Pokémon aleatórios dela e você fica com um; depois o time encara os ginásios, a Elite Four e o campeão. Perdeu uma batalha, a jornada acaba.`,
                `Pick a region. In ${TEAM_SIZE} rounds, 3 random Pokémon from it show up and you keep one; then the team faces the gyms, the Elite Four and the champion. Lose a battle and the journey ends.`,
              )}{' '}
              <GuideLink id="mestre-pokemon" play />
            </p>
            <div className="tb-setting gm-mode">
              <span id="gm-mode">{localized('Modo', 'Mode')}</span>
              <div className="tb-segmented" role="radiogroup" aria-labelledby="gm-mode">
                {(['normal', 'hard'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    onClick={() => {
                      setMode(m);
                      setPasswordNote(null);
                      if (m === 'hard' && !isHardOpen(region)) setRegion('kanto');
                    }}
                  >
                    {m === 'normal' ? 'Normal' : 'Hard'}
                  </button>
                ))}
              </div>
            </div>
            {mode === 'hard' && (
              <p className="tb-note gm-hard-note">
                {localized(
                  'No Hard, todo treinador tem 6 Pokémon e não há trocas de opção. As regiões abrem uma de cada vez: vire Mestre numa para liberar a próxima.',
                  'In Hard, every trainer has 6 Pokémon and there are no new options. Regions open one at a time: become Master in one to unlock the next.',
                )}
              </p>
            )}
            <div
              className="gm-regions"
              role="radiogroup"
              aria-label={localized('Região', 'Region')}
            >
              {REGIONS.map((r) => {
                const saved = loadState<Run>(runKey(day, r, mode));
                const locked = mode === 'hard' && !isHardOpen(r);
                const before = hardPrevious(r);
                return (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={!madnessPicked && region === r}
                    disabled={locked}
                    className={`gm-region${r === 'nacional' ? ' gm-region--mega' : ''}${
                      locked ? ' is-locked' : ''
                    }`}
                    style={{ '--cond': REGION_COLORS[r] } as CSSProperties}
                    onClick={() => {
                      setRegion(r);
                      setMadnessPicked(false);
                    }}
                  >
                    <span className="gm-region-sprites" aria-hidden="true">
                      {REGION_SPRITES[r].map((id) => (
                        <img key={id} src={spriteUrl(id)} alt="" loading="lazy" />
                      ))}
                    </span>
                    <span className="gm-region-text">
                      <strong>{regionName(r)}</strong>
                      <small>
                        {locked && before
                          ? r === 'nacional'
                            ? localized(
                                'Zere todas as regiões no Hard',
                                'Clear every region in Hard',
                              )
                            : localized(
                                `Zere ${regionName(before)} no Hard`,
                                `Clear ${regionName(before)} in Hard`,
                              )
                          : r === 'nacional'
                            ? localized('18 ginásios · Liga das Lendas', '18 gyms · Legends League')
                            : localized(
                                `${LEAGUES[r].gyms.length} ginásios, Elite Four e campeão`,
                                `${LEAGUES[r].gyms.length} gyms, Elite Four and champion`,
                              )}
                      </small>
                    </span>
                    {locked && <Lock className="gm-region-lock" aria-hidden="true" />}
                    {saved?.started && (
                      <span className="gm-region-done">
                        <Check aria-hidden="true" />
                        {localized('Feito hoje', 'Done today')}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                role="radio"
                aria-checked={madnessPicked}
                aria-label={madnessOpen ? 'Madness' : localized('Trancado', 'Locked')}
                disabled={!madnessOpen}
                className={`gm-region gm-region--madness${madnessOpen ? '' : ' is-sealed'}`}
                onClick={() => setMadnessPicked(true)}
              >
                {madnessOpen ? (
                  <>
                    <span className="gm-region-sprites" aria-hidden="true">
                      {MADNESS_SPRITES.map((id) => (
                        <img key={id} src={spriteUrl(id)} alt="" loading="lazy" />
                      ))}
                    </span>
                    <span className="gm-region-text">
                      <strong>Madness</strong>
                      <small>
                        {localized(
                          'Lendários e Megas · torneio mata-mata com 16 treinadores',
                          'Legendaries and Megas · knockout tournament with 16 trainers',
                        )}
                      </small>
                    </span>
                    {loadState<Run>(runKey(day, 'nacional', 'normal', true))?.started && (
                      <span className="gm-region-done">
                        <Check aria-hidden="true" />
                        {localized('Feito hoje', 'Done today')}
                      </span>
                    )}
                  </>
                ) : (
                  <Lock className="gm-madness-lock" aria-hidden="true" />
                )}
              </button>
            </div>
            <form
              className="gm-password"
              onSubmit={(e) => {
                e.preventDefault();
                tryPassword();
              }}
            >
              <label htmlFor="gm-password">
                <KeyRound aria-hidden="true" />
                {localized('Tenho uma senha', 'I have a password')}
              </label>
              <input
                id="gm-password"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="submit" className="tb-button" disabled={!password.trim()}>
                {localized('Usar senha', 'Use password')}
              </button>
              {passwordNote && (
                <p className="tb-note" role="status">
                  {passwordNote}
                </p>
              )}
            </form>
            <PlayerPicker player={player} onChange={setPlayer} />
            <div className="gm-actions gm-actions--row">
              <button type="button" className="tb-button" onClick={() => start(true)}>
                <Trophy aria-hidden="true" />
                {loadState<Run>(runKey(day, region, mode, madnessPicked))
                  ? localized('Continuar o desafio do dia', "Continue today's challenge")
                  : localized('Desafio do dia', 'Daily challenge')}
              </button>
              <button type="button" className="tb-button" onClick={() => start(false)}>
                <Shuffle aria-hidden="true" />
                {localized('Jogo livre', 'Free play')}
              </button>
            </div>
          </section>
        )}

        {run && !run.started && (
          <div className="gm-run-head">
            <span>
              {runName(run)}
              {run.mode === 'hard' && !run.madness ? ' Hard' : ''} ·{' '}
              {run.daily
                ? localized('desafio do dia', 'daily challenge')
                : localized('jogo livre', 'free play')}
            </span>
            <button type="button" className="gm-link-button" onClick={backToStart}>
              {localized('Trocar região', 'Change region')}
            </button>
          </div>
        )}

        {run && (
          <>
            {shinyFound !== null && data.byId.get(shinyFound) && (
              <p className="gm-shiny-found" role="status">
                <img src={shinySpriteUrl(shinyFound)} alt="" />
                <span>
                  <Sparkles aria-hidden="true" />
                  {localized(
                    `${monName(data.byId.get(shinyFound)!)} veio shiny!`,
                    `${monName(data.byId.get(shinyFound)!)} came shiny!`,
                  )}
                </span>
              </p>
            )}
          </>
        )}

        {run && (
          <BallTeam
            team={team}
            size={TEAM_SIZE}
            label={localized('Seu time', 'Your team')}
            shiny={run.shinies}
          />
        )}

        {run && options.length > 0 && (
          <section className="tb-panel gm-draft" key={`${run.picks.length}:${run.rerolls}`}>
            <p className="gm-stage-count">
              {localized(
                `Rodada ${run.picks.length + 1} de ${TEAM_SIZE} · ${runName(run)}`,
                `Round ${run.picks.length + 1} of ${TEAM_SIZE} · ${runName(run)}`,
              )}
            </p>
            <h3>{localized('Escolha um para o time', 'Pick one for the team')}</h3>
            <div className="gm-offers">
              {options.map((mon) => (
                <button
                  key={mon.id}
                  type="button"
                  className="gm-offer"
                  onClick={() => {
                    // Shiny is only rolled once picked, like finding one in the wild.
                    const shiny = rollShiny();
                    if (shiny) setShinyFound(mon.id);
                    setRun({
                      ...withSeen(run, options),
                      picks: [...run.picks, mon.id],
                      shinies: shiny ? [...(run.shinies ?? []), mon.id] : run.shinies,
                    });
                  }}
                >
                  <img src={spriteUrl(mon.id)} alt="" />
                  <strong>{monName(mon)}</strong>
                  <span className="gm-offer-types">
                    {mon.types.map((t) => (
                      <TypeBadge key={t} type={t} />
                    ))}
                  </span>
                  {mon.id === DITTO && (
                    <small className="gm-offer-note">
                      {localized(
                        'Vira o 1º Pokémon que enfrenta em cada batalha',
                        'Becomes the first Pokémon it faces in each battle',
                      )}
                    </small>
                  )}
                </button>
              ))}
            </div>
            {rerollsFor(run.region, run.mode) > 0 && (
              <button
                type="button"
                className="tb-button tb-button--quiet"
                disabled={run.rerolls === 0}
                onClick={() => setRun({ ...withSeen(run, options), rerolls: run.rerolls - 1 })}
              >
                <Shuffle aria-hidden="true" />
                {localized(`Trocar opções (${run.rerolls})`, `New options (${run.rerolls})`)}
              </button>
            )}
          </section>
        )}

        {run && team.length === TEAM_SIZE && (
          <section className="tb-panel gm-rating">
            <h3>
              {localized('Nota do time', 'Team rating')}: <strong>{rating.total}</strong>/100
            </h3>
            <Meter label={localized('Força', 'Power')} value={rating.power} />
            <Meter label={localized('Cobertura', 'Coverage')} value={rating.coverage} />
            <Meter label={localized('Defesa', 'Defense')} value={rating.defense} />
            {!run.started && <div className="gm-speed gm-speed--start">{controls}</div>}
            {!run.started && (
              <button
                type="button"
                className="tb-button"
                onClick={() => {
                  following.current = true;
                  setShown(0);
                  setRun({ ...run, started: true });
                }}
              >
                <Swords aria-hidden="true" />
                {localized('Partir para a jornada', 'Start the journey')}
              </button>
            )}
          </section>
        )}

        {run && best && <BestTeamPanel best={best} team={team} shinies={run.shinies} />}

        {run?.started && (
          <>
            {!finished && (
              <div className="gm-actions gm-actions--row gm-speed gm-journey-bar">
                {controls}
                {!auto && (
                  <button
                    type="button"
                    className="tb-button"
                    onClick={() => {
                      following.current = true;
                      setShown((n) => n + 1);
                    }}
                  >
                    <Play aria-hidden="true" />
                    {localized('Próxima batalha', 'Next battle')}
                  </button>
                )}
                <button
                  type="button"
                  className="tb-button tb-button--quiet"
                  onClick={() => setShown(battles.length)}
                >
                  <FastForward aria-hidden="true" />
                  {localized('Pular para o fim', 'Skip to the end')}
                </button>
              </div>
            )}
            <ol className="gm-journey" aria-live="polite" ref={journeyRef}>
              {battles.slice(0, shown).map((b) => (
                <BattleRow
                  key={`${b.stage}:${b.index}`}
                  battle={b}
                  region={run.region}
                  gyms={league.gyms.length}
                  eliteTitle={league.eliteTitle}
                  byId={data.byId}
                  shinies={run.shinies}
                />
              ))}
            </ol>
            {tournament && (
              <MadnessBracket
                result={tournament}
                revealed={finished ? ROUNDS : Math.min(shown, ROUNDS)}
                player={playerName(player)}
                playerSprite={player.sprite}
              />
            )}
            {finished && lastBattle && (
              <JourneyCard
                player={player}
                place={runName(run)}
                title={
                  tournament
                    ? master
                      ? localized('Campeão do Madness!', 'Madness Champion!')
                      : localized(
                          `Caiu para ${lastBattle.trainer.name}`,
                          `Fell to ${lastBattle.trainer.name}`,
                        )
                    : master
                      ? league.master
                        ? localized('Virou Campeão!', 'Became Champion!')
                        : localized('Virou Mestre Pokémon!', 'Became a Pokémon Master!')
                      : localized(
                          `Parou em ${lastBattle.trainer.name}`,
                          `Stopped at ${lastBattle.trainer.name}`,
                        )
                }
                progress={
                  // How far into the league it went (the badges are on the card already).
                  tournament
                    ? master
                      ? undefined
                      : MADNESS_ROUNDS[battles.length - 1]
                    : !master && badges === league.gyms.length
                      ? `${league.eliteTitle} ${battles.filter((b) => b.stage === 'elite' && b.won).length}/${league.elite.length}`
                      : undefined
                }
                crowned={master}
                mode={`${run.mode === 'hard' && !run.madness ? 'Hard · ' : ''}${
                  run.daily
                    ? `${localized('Desafio do dia', 'Daily challenge')} ${shortDate(day)}`
                    : localized('Jogo livre', 'Free play')
                }`}
                region={run.region}
                seed={run.seed}
                gyms={league.gyms}
                team={team}
                battles={battles}
                shinies={run.shinies}
                mvp={mvp?.id}
              />
            )}
            {finished && lastBattle && (
              <section className={`tb-panel gm-result gm-final${master ? ' is-master' : ''}`}>
                {best && engineJourney && (
                  <EngineJourney
                    same={best.team.every((m, i) => m.id === team[i]?.id)}
                    engine={engineJourney.battles}
                    mine={battles}
                    champion={engineJourney.champion}
                    league={league}
                  />
                )}
                <div className="gm-actions gm-actions--row gm-actions--center">
                  <button type="button" className="tb-button" onClick={share}>
                    {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
                    {copied
                      ? localized('Resultado copiado', 'Result copied')
                      : localized('Compartilhar', 'Share')}
                  </button>
                  <button type="button" className="tb-button" onClick={backToStart}>
                    <RotateCcw aria-hidden="true" />
                    {localized('Nova jornada', 'New journey')}
                  </button>
                </div>
                {master && run.mode === 'hard' && nextHard && (
                  <div className="gm-hard-unlock" role="status">
                    <p>
                      <KeyRound aria-hidden="true" />
                      {localized(
                        `${regionName(nextHard)} liberada no Hard! Anote a senha: `,
                        `${regionName(nextHard)} unlocked in Hard! Write down the password: `,
                      )}
                      <strong>{HARD_PASSWORDS[nextHard]}</strong>
                    </p>
                    <small>
                      {localized(
                        `Ela guarda o seu progresso: em outro aparelho, ou se limpar os dados do navegador, digite-a em "Tenho uma senha" no início do jogo para liberar de novo todas as regiões do Hard até ${regionName(nextHard)}.`,
                        `It keeps your progress: on another device, or if you clear the browser's data, type it in "I have a password" at the start of the game to unlock every Hard region up to ${regionName(nextHard)} again.`,
                      )}
                    </small>
                  </div>
                )}
                {master && league.master && silverDone !== null && (
                  <p className="gm-silver-done">
                    {silverDone
                      ? localized(
                          '🏔️ Você venceu o Red no Monte Prateado. 👑',
                          '🏔️ You beat Red on Mt. Silver. 👑',
                        )
                      : localized('🏔️ Red venceu no Monte Prateado…', '🏔️ Red won on Mt. Silver…')}
                  </p>
                )}
                {master && league.master && silverDone === null && (
                  <button
                    type="button"
                    className="tb-button gm-silver-call"
                    onClick={() => {
                      saveState(SILVER_KEY, {
                        region: run.region,
                        seed: run.seed,
                        daily: run.daily,
                        day,
                        picks: run.picks,
                        shinies: run.shinies,
                        mode: run.mode,
                      } satisfies SilverTrip);
                      setLeaving(true);
                      window.setTimeout(
                        () => navigate('/jogos/mestre-pokemon/monte-prateado/'),
                        1400,
                      );
                    }}
                  >
                    <Mountain aria-hidden="true" />
                    {localized(
                      'Algo te chama no Monte Prateado…',
                      'Something calls from Mt. Silver…',
                    )}
                  </button>
                )}
              </section>
            )}
            {leaving && <div className="gm-blackout" aria-hidden="true" />}
          </>
        )}

        <details className="gm-rules">
          <summary>{localized('Como a simulação funciona', 'How the simulation works')}</summary>
          <p>
            {localized(
              'A nota do time junta força (atributos base), cobertura (quantos tipos o time acerta com vantagem) e defesa (fraquezas repetidas). Cada batalha é uma sequência de duelos: o treinador manda o Pokémon que o seu time enfrenta pior, você responde com o melhor confronto (guardando quem é a única resposta a uma ameaça que ainda vem), e quem vence depende dos atributos, da vantagem de tipo, do dano que já levou e de um pouco de sorte. Os adversários ficam mais fortes a cada ginásio.',
              'The team rating mixes power (base stats), coverage (how many types the team hits hard) and defense (repeated weaknesses). Each battle is a row of duels: the trainer sends the Pokémon your team handles worst, you answer with the best matchup (keeping back the only answer to a threat still to come), and the winner depends on stats, type advantage, damage taken and some luck. Opponents get stronger at every gym.',
            )}
          </p>
        </details>
        <GameGuide id="mestre-pokemon" />
      </div>
    </PokedexFrame>
  );
}
