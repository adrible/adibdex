import { useEffect, useMemo, useState } from 'react';
import { Check, Flag, Share2 } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { AnswerList } from '@/components/games/AnswerList';
import { ConditionBadge, ConditionLegend, ConditionRules } from '@/components/games/ConditionBadge';
import { GuessInput } from '@/components/games/GuessInput';
import { localized } from '@/lib/language';
import { monName, spriteUrl, useGamesData, type GameMon } from '@/features/games/data';
import { loadState, saveState, shortDate, todayKey } from '@/features/games/daily';
import {
  MAX_GUESSES,
  answers,
  buildConditions,
  buildPuzzle,
  rarity,
  tier,
  type SudomonMode,
} from '@/features/games/sudomon';
import './teambuilder.css';
import './games.css';

interface SavedGame {
  /** Condition IDs, so the grid never changes during the day even if the data is updated. */
  rows: string[];
  cols: string[];
  cells: (number | null)[];
  guesses: number;
  done: boolean;
}

export default function SudomonPage() {
  const { data, isError } = useGamesData();
  const [mode, setMode] = useState<SudomonMode>('normal');
  const day = todayKey();
  const key = `sudomon:${day}:${mode}`;

  const puzzle = useMemo(() => {
    if (!data) return null;
    const built = buildPuzzle(data, mode, day);
    const saved = loadState<SavedGame>(key);
    if (!saved) return built;
    // Rebuild the saved grid from its condition IDs.
    const all = new Map(buildConditions(data).map((c) => [c.id, c] as const));
    const rows = saved.rows.map((id) => all.get(id));
    const cols = saved.cols.map((id) => all.get(id));
    return rows.every(Boolean) && cols.every(Boolean)
      ? { ...built, rows: rows as typeof built.rows, cols: cols as typeof built.cols }
      : built;
  }, [data, mode, day, key]);

  const [game, setGame] = useState<SavedGame | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [miss, setMiss] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAnswers, setShowAnswers] = useState<number | null>(null);

  useEffect(() => {
    if (!puzzle) return;
    const saved = loadState<SavedGame>(key);
    setGame(
      saved ?? {
        rows: puzzle.rows.map((c) => c.id),
        cols: puzzle.cols.map((c) => c.id),
        cells: Array(9).fill(null),
        guesses: 0,
        done: false,
      },
    );
    setSelected(null);
    setShowAnswers(null);
  }, [puzzle, key]);

  useEffect(() => {
    if (game) saveState(key, game);
  }, [game, key]);

  if (isError)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page">
          <p>{localized('Não foi possível carregar o jogo.', 'Could not load the game.')}</p>
        </div>
      </PokedexFrame>
    );
  if (!data || !puzzle || !game)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );

  const used = new Set(game.cells.filter((id): id is number => id !== null));
  const left = MAX_GUESSES - game.guesses;
  const cellRarity = (index: number) => {
    const id = game.cells[index];
    const mon = id !== null ? data.byId.get(id) : undefined;
    return mon ? rarity(mon, puzzle.rows[Math.floor(index / 3)], puzzle.cols[index % 3]) : 0;
  };
  const score = game.cells.reduce<number>((sum, _, i) => sum + cellRarity(i), 0);
  const filled = used.size;

  const guess = (mon: GameMon) => {
    if (selected === null || game.done) return;
    const row = puzzle.rows[Math.floor(selected / 3)];
    const col = puzzle.cols[selected % 3];
    const right = row.test(mon) && col.test(mon);
    const cells = [...game.cells];
    if (right) cells[selected] = mon.id;
    const guesses = game.guesses + 1;
    const done = guesses >= MAX_GUESSES || cells.every((c) => c !== null);
    setGame({ ...game, cells, guesses, done });
    if (right) setSelected(null);
    else {
      setMiss(selected);
      window.setTimeout(() => setMiss(null), 700);
    }
  };

  const share = async () => {
    const grid = [0, 1, 2]
      .map((r) =>
        [0, 1, 2]
          .map((c) => {
            const i = r * 3 + c;
            if (game.cells[i] === null) return '⬜';
            const value = cellRarity(i);
            return value >= 70 ? '🟪' : value >= 45 ? '🟦' : '🟩';
          })
          .join(''),
      )
      .join('\n');
    const text = `Sudomon ${shortDate(day)} (${mode === 'hard' ? localized('difícil', 'hard') : 'normal'})\n${grid}\n${localized('Raridade', 'Rarity')} ${score} · ${filled}/9\nadibdex.com/jogos/sudomon`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o resultado:', 'Copy the result:'), text);
    }
  };

  const selectedRow = selected !== null ? puzzle.rows[Math.floor(selected / 3)] : null;
  const selectedCol = selected !== null ? puzzle.cols[selected % 3] : null;

  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <GameHeader
          game="sudomon"
          title="Sudomon"
          tagline={localized('Um Pokémon para cada cruzamento', 'One Pokémon for every crossing')}
          aside={shortDate(day)}
        />

        <div className="tb-toolbar">
          <div className="tb-setting">
            <span id="gm-mode">{localized('Modo', 'Mode')}</span>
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
                  aria-checked={mode === value}
                  onClick={() => setMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="gm-counters" aria-live="polite">
            <span>
              {localized('Palpites', 'Guesses')}: <strong>{left}</strong>
            </span>
            <span>
              {localized('Raridade', 'Rarity')}: <strong>{score}</strong>
            </span>
          </div>
        </div>
        <p className="tb-note">
          {mode === 'hard'
            ? localized(
                'Difícil: entram habilidades, cor, peso, altura, atributos, Gigantamax, evolução com item ou ramificada e grupos especiais.',
                'Hard: abilities, color, weight, height, stats, Gigantamax, item or branched evolution and special groups too.',
              )
            : localized(
                'Escolha um quadrado e diga um Pokémon que cumpra a linha e a coluna. Cada Pokémon vale uma vez; formas regionais, Megas e Gigantamax contam como Pokémon próprios.',
                'Pick a square and name a Pokémon that meets its row and column. Each Pokémon counts once; regional forms, Megas and Gigantamax count as their own.',
              )}{' '}
          <GuideLink id="sudomon" play />
        </p>

        <div className="gm-grid" role="grid" aria-label="Sudomon">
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
                const id = game.cells[index];
                const mon = id !== null ? data.byId.get(id) : undefined;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="gridcell"
                    className={`gm-cell${mon ? ` is-filled ${tier(cellRarity(index))}` : ''}${miss === index ? ' is-miss' : ''}`}
                    aria-current={selected === index ? 'true' : undefined}
                    aria-label={`${r.label} × ${c.label}${mon ? `: ${monName(mon)}` : ''}`}
                    disabled={!game.done && !!mon}
                    onClick={() => (game.done ? setShowAnswers(index) : !mon && setSelected(index))}
                  >
                    {mon ? (
                      <>
                        <img src={spriteUrl(mon.id)} alt="" />
                        <span className="gm-cell-name">{monName(mon)}</span>
                        <span className="gm-cell-rarity">
                          {localized('raridade', 'rarity')} {cellRarity(index)}
                        </span>
                      </>
                    ) : (
                      <span className="gm-cell-empty">{game.done ? '—' : '+'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {!game.done && selectedRow && selectedCol && (
          <section className="tb-panel gm-ask">
            <h3 className="gm-ask-title">
              <ConditionBadge condition={selectedRow} />
              <span aria-hidden="true">×</span>
              <ConditionBadge condition={selectedCol} />
            </h3>
            <ConditionRules conditions={[selectedRow, selectedCol]} />
            <GuessInput pool={data.grid} used={used} onPick={guess} autoFocus />
            {miss !== null && (
              <p className="tb-bad gm-miss" role="status">
                {localized('Não cumpre as duas condições.', 'It does not meet both conditions.')}
              </p>
            )}
          </section>
        )}

        {!game.done && (
          <div className="gm-actions">
            <button
              type="button"
              className="tb-button"
              onClick={() => setGame({ ...game, done: true })}
            >
              <Flag aria-hidden="true" />
              {localized('Encerrar e ver respostas', 'End and see answers')}
            </button>
          </div>
        )}

        {game.done && (
          <section className="tb-panel gm-result">
            <h3>
              {filled === 9
                ? localized('Grade completa!', 'Grid complete!')
                : localized(`${filled} de 9 quadrados`, `${filled} of 9 squares`)}
            </h3>
            <p>
              {localized('Raridade total', 'Total rarity')}: <strong>{score}</strong>{' '}
              {localized('(máximo 900)', '(max 900)')}
            </p>
            <button type="button" className="tb-button" onClick={share}>
              {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
              {copied
                ? localized('Resultado copiado', 'Result copied')
                : localized('Compartilhar resultado', 'Share result')}
            </button>
            <p className="tb-note">
              {localized(
                'Toque num quadrado para ver as respostas possíveis.',
                'Tap a square to see the possible answers.',
              )}
            </p>
            {showAnswers !== null && (
              <div className="gm-answers">
                <h4>
                  {puzzle.rows[Math.floor(showAnswers / 3)].label} ×{' '}
                  {puzzle.cols[showAnswers % 3].label}
                </h4>
                <AnswerList
                  list={answers(
                    data.grid,
                    puzzle.rows[Math.floor(showAnswers / 3)],
                    puzzle.cols[showAnswers % 3],
                  )}
                  score={(m) =>
                    rarity(
                      m,
                      puzzle.rows[Math.floor(showAnswers / 3)],
                      puzzle.cols[showAnswers % 3],
                    )
                  }
                />
              </div>
            )}
          </section>
        )}

        <ConditionLegend conditions={[...puzzle.rows, ...puzzle.cols]} />
        <details className="gm-rules">
          <summary>{localized('Como a raridade é calculada', 'How rarity works')}</summary>
          <p>
            {localized(
              'Não depende do que outras pessoas escolheram. Ela mistura o quanto o Pokémon é conhecido (jogos em que apareceu, geração, se é inicial, lendário ou um ícone, uso no competitivo) com o quanto é fácil esquecer que ele cumpre a condição: tipo secundário, habilidade oculta, forma regional, peso, cor. Vai de 0 (todo mundo lembra) a 100.',
              'It does not depend on what others chose. It mixes how well known the Pokémon is (games it appeared in, generation, starter, legendary or icon, competitive usage) with how easy it is to forget that it meets the condition: secondary type, hidden ability, regional form, weight, color. From 0 (everyone remembers) to 100.',
            )}
          </p>
        </details>
        <GameGuide id="sudomon" />
      </div>
    </PokedexFrame>
  );
}
