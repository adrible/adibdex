import { useEffect, useMemo, useState } from 'react';
import { Circle, Flag, RotateCcw, SkipForward, X } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { ConditionBadge, ConditionLegend, ConditionRules } from '@/components/games/ConditionBadge';
import { GuessInput } from '@/components/games/GuessInput';
import { localized } from '@/lib/language';
import { monName, spriteUrl, useGamesData, type GameMon } from '@/features/games/data';
import { loadState, saveState } from '@/features/games/daily';
import { buildPuzzle, rarity, type SudomonMode } from '@/features/games/sudomon';
import { outcome, type Claim, type Player } from '@/features/games/velha';
import { scrollToGameTop } from '@/features/games/scroll';
import './teambuilder.css';
import './games.css';

interface Match {
  seed: string;
  mode: SudomonMode;
  cells: (Claim | null)[];
  turn: Player;
  /** Who starts: alternates between matches. */
  first: Player;
  ended: boolean;
  /** Already added to the scoreboard. */
  scored?: boolean;
}

const KEY = 'velha:match';
const SCORE_KEY = 'velha:score';
const newSeed = () => Math.random().toString(36).slice(2, 10);

const PLAYERS = [
  { name: localized('Vermelho', 'Red'), Mark: X },
  { name: localized('Azul', 'Blue'), Mark: Circle },
] as const;

function newMatch(mode: SudomonMode, first: Player): Match {
  return { seed: newSeed(), mode, cells: Array(9).fill(null), turn: first, first, ended: false };
}

export default function VelhaPage() {
  const { data, isError } = useGamesData();
  const [match, setMatch] = useState<Match>(() => loadState<Match>(KEY) ?? newMatch('normal', 0));
  const [score, setScore] = useState<[number, number]>(
    () => loadState<[number, number]>(SCORE_KEY) ?? [0, 0],
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const puzzle = useMemo(
    () => (data ? buildPuzzle(data, match.mode, `velha:${match.seed}`) : null),
    [data, match.mode, match.seed],
  );
  const result = useMemo(
    () => (data && puzzle ? outcome(match.cells, puzzle, data.byId, match.ended) : null),
    [data, puzzle, match.cells, match.ended],
  );

  useEffect(() => {
    saveState(KEY, match);
  }, [match]);
  useEffect(() => {
    saveState(SCORE_KEY, score);
  }, [score]);
  // A finished match counts once in the scoreboard, even after a reload.
  useEffect(() => {
    if (!result || match.scored) return;
    if (result.kind !== 'draw')
      setScore((s) => (result.player === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
    setMatch((m) => ({ ...m, scored: true }));
  }, [result, match.scored]);

  if (isError)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page">
          <p>{localized('Não foi possível carregar o jogo.', 'Could not load the game.')}</p>
        </div>
      </PokedexFrame>
    );
  if (!data || !puzzle)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );

  const used = new Set(match.cells.filter(Boolean).map((c) => c!.id));
  const other = (p: Player) => (p === 0 ? 1 : 0) as Player;
  const cellRarity = (index: number) => {
    const mon = match.cells[index] && data.byId.get(match.cells[index]!.id);
    return mon ? rarity(mon, puzzle.rows[Math.floor(index / 3)], puzzle.cols[index % 3]) : 0;
  };

  const play = (mon: GameMon) => {
    if (selected === null || result) return;
    const row = puzzle.rows[Math.floor(selected / 3)];
    const col = puzzle.cols[selected % 3];
    const next = other(match.turn);
    if (row.test(mon) && col.test(mon)) {
      const cells = [...match.cells];
      cells[selected] = { id: mon.id, player: match.turn };
      setMatch({ ...match, cells, turn: next });
      setMessage(null);
    } else {
      setMatch({ ...match, turn: next });
      setMessage(
        localized(
          `${monName(mon)} não cumpre as duas condições. Vez do ${PLAYERS[next].name}.`,
          `${monName(mon)} does not meet both conditions. ${PLAYERS[next].name}'s turn.`,
        ),
      );
    }
    setSelected(null);
  };

  const restart = (mode = match.mode) => {
    setMatch(newMatch(mode, other(match.first)));
    setSelected(null);
    setMessage(null);
    scrollToGameTop();
  };

  const { Mark } = PLAYERS[match.turn];
  const winnerLine = result?.kind === 'line' ? result.line : [];

  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <GameHeader
          game="tic-poke-toe"
          title="Tic Poke Toe"
          tagline={localized(
            'Vermelho contra Azul numa grade do Sudomon',
            'Red against Blue on a Sudomon grid',
          )}
        />

        <div className="tb-toolbar">
          <div className="tb-setting">
            <span id="gm-mode">{localized('Grade', 'Grid')}</span>
            <div className="tb-segmented" role="radiogroup" aria-labelledby="gm-mode">
              {(
                [
                  ['normal', 'Normal'],
                  ['hard', localized('Difícil', 'Hard')],
                ] as [SudomonMode, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={match.mode === value}
                  onClick={() => value !== match.mode && restart(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="gm-scoreboard" aria-label={localized('Placar', 'Score')}>
            {PLAYERS.map((p, i) => (
              <span key={i} className={`gm-player gm-player--${i}`}>
                <p.Mark aria-hidden="true" />
                {p.name} <strong>{score[i]}</strong>
              </span>
            ))}
          </div>
        </div>
        <p className="tb-note">
          {localized(
            'Dois jogadores no mesmo aparelho, um de cada vez: escolha um quadrado e diga um Pokémon que cumpra a linha e a coluna. Errou, passa a vez. Três em linha vence; se der velha, ganha quem tiver as respostas mais raras.',
            'Two players on the same device, one at a time: pick a square and name a Pokémon that meets its row and column. A wrong answer passes the turn. Three in a row wins; in a tie, the rarer answers win.',
          )}{' '}
          <GuideLink id="tic-poke-toe" play />
        </p>

        {!result && (
          <p className={`gm-turn gm-turn--${match.turn}`} aria-live="polite">
            <Mark aria-hidden="true" />
            {localized(`Vez do ${PLAYERS[match.turn].name}`, `${PLAYERS[match.turn].name}'s turn`)}
          </p>
        )}

        <div className="gm-grid" role="grid" aria-label="Tic Poke Toe">
          <div className="gm-corner" aria-hidden="true" />
          {puzzle.cols.map((c) => (
            <div key={c.id} className="gm-head gm-head--col" role="columnheader">
              <ConditionBadge condition={c} />
            </div>
          ))}
          {puzzle.rows.map((r, ri) => (
            <div key={r.id} className="gm-row" role="row">
              <div className="gm-head gm-head--row" role="rowheader">
                <ConditionBadge condition={r} />
              </div>
              {puzzle.cols.map((c, ci) => {
                const index = ri * 3 + ci;
                const claim = match.cells[index];
                const mon = claim ? data.byId.get(claim.id) : undefined;
                const Owner = claim ? PLAYERS[claim.player].Mark : null;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="gridcell"
                    className={`gm-cell${claim ? ` is-filled gm-cell--p${claim.player}` : ''}${winnerLine.includes(index) ? ' is-winning' : ''}`}
                    aria-current={selected === index ? 'true' : undefined}
                    aria-label={`${r.label} × ${c.label}${mon && claim ? `: ${monName(mon)}, ${PLAYERS[claim.player].name}` : ''}`}
                    disabled={!!claim || !!result}
                    onClick={() => setSelected(index)}
                  >
                    {mon && Owner ? (
                      <>
                        <Owner className="gm-cell-mark" aria-hidden="true" />
                        <img src={spriteUrl(mon.id)} alt="" />
                        <span className="gm-cell-name">{monName(mon)}</span>
                        <span className="gm-cell-rarity">
                          {localized('raridade', 'rarity')} {cellRarity(index)}
                        </span>
                      </>
                    ) : (
                      <span className="gm-cell-empty">{result ? '—' : '+'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {!result && selected !== null && (
          <section className={`tb-panel gm-ask gm-ask--p${match.turn}`}>
            <h3 className="gm-ask-title">
              <ConditionBadge condition={puzzle.rows[Math.floor(selected / 3)]} />
              <span aria-hidden="true">×</span>
              <ConditionBadge condition={puzzle.cols[selected % 3]} />
            </h3>
            <ConditionRules
              conditions={[puzzle.rows[Math.floor(selected / 3)], puzzle.cols[selected % 3]]}
            />
            <GuessInput
              pool={data.grid}
              used={used}
              onPick={play}
              placeholder={localized(
                `${PLAYERS[match.turn].name}, qual Pokémon?`,
                `${PLAYERS[match.turn].name}, which Pokémon?`,
              )}
              autoFocus
            />
          </section>
        )}
        {message && !result && (
          <p className="tb-bad gm-miss gm-velha-message" role="status">
            {message}
          </p>
        )}

        {result && (
          <section className="tb-panel gm-result gm-final">
            <h3>
              {result.kind === 'draw'
                ? localized('Empate!', 'Draw!')
                : localized(
                    `${PLAYERS[result.player].name} venceu!`,
                    `${PLAYERS[result.player].name} wins!`,
                  )}
            </h3>
            <p>
              {result.kind === 'line'
                ? localized('Três em linha.', 'Three in a row.')
                : localized(
                    `Deu velha: raridade ${result.totals[0]} × ${result.totals[1]}.`,
                    `A tie on the board: rarity ${result.totals[0]} × ${result.totals[1]}.`,
                  )}
            </p>
            <button type="button" className="tb-button" onClick={() => restart()}>
              <RotateCcw aria-hidden="true" />
              {localized('Nova partida', 'New match')}
            </button>
          </section>
        )}

        {!result && (
          <div className="gm-actions gm-actions--row">
            <button
              type="button"
              className="tb-button"
              onClick={() => {
                setMatch({ ...match, turn: other(match.turn) });
                setSelected(null);
                setMessage(null);
              }}
            >
              <SkipForward aria-hidden="true" />
              {localized('Passar a vez', 'Pass')}
            </button>
            <button
              type="button"
              className="tb-button"
              onClick={() => setMatch({ ...match, ended: true })}
            >
              <Flag aria-hidden="true" />
              {localized('Encerrar pela raridade', 'End by rarity')}
            </button>
          </div>
        )}

        <ConditionLegend conditions={[...puzzle.rows, ...puzzle.cols]} />
        <p className="tb-note gm-online-note">
          {localized(
            'Partida online, cada um no seu aparelho: em breve.',
            'Online matches, each on their own device: coming soon.',
          )}
        </p>
        <GameGuide id="tic-poke-toe" />
      </div>
    </PokedexFrame>
  );
}
