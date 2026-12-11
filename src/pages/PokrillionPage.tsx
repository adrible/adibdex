import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Share2, X } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { AnswerList } from '@/components/games/AnswerList';
import { ConditionBadge } from '@/components/games/ConditionBadge';
import { GuessInput } from '@/components/games/GuessInput';
import { localized } from '@/lib/language';
import { monName, spriteUrl, useGamesData, type GameMon } from '@/features/games/data';
import { loadState, saveState, shortDate, todayKey } from '@/features/games/daily';
import { buildConditions, tier, type Condition } from '@/features/games/sudomon';
import {
  QUESTIONS,
  buildQuestions,
  meets,
  questionAnswers,
  questionRarity,
  type Question,
} from '@/features/games/pokrillion';
import './teambuilder.css';
import './games.css';

interface Pick {
  id: number;
  ok: boolean;
}

interface SavedGame {
  /** Condition IDs, so the questions never change during the day even if the data is updated. */
  questions: string[][];
  picks: (Pick | null)[];
  done: boolean;
}

/** Counts from 0 up to `value`, for the points of a fresh answer. */
function useCountUp(value: number) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

function Prompt({ question }: { question: Question }) {
  return (
    <span className="gm-prompt">
      {question.conditions.map((c, i) => (
        <span key={c.id} className="gm-prompt-part">
          {i > 0 && <span className="gm-question-and">{localized('e', 'and')}</span>}
          <ConditionBadge condition={c} />
        </span>
      ))}
    </span>
  );
}

/** What just happened: the answer, its points and the rarest answers it could have been. */
function Feedback({
  question,
  mon,
  ok,
  valid,
  onNext,
  last,
}: {
  question: Question;
  mon: GameMon;
  ok: boolean;
  valid: GameMon[];
  onNext: () => void;
  last: boolean;
}) {
  const value = ok ? questionRarity(mon, question) : 0;
  const shown = useCountUp(value);
  const beaten = ok
    ? Math.round(
        (100 * valid.filter((m) => questionRarity(m, question) < value).length) / valid.length,
      )
    : 0;
  return (
    <div className={`gm-feedback ${ok ? tier(value) : 'is-wrong'}`} role="status">
      <img className="gm-feedback-sprite" src={spriteUrl(mon.id)} alt="" />
      <div className="gm-feedback-body">
        <p className="gm-feedback-name">
          {ok ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
          <span className={ok ? undefined : 'gm-struck'}>{monName(mon)}</span>
        </p>
        {ok ? (
          <>
            <p className="gm-feedback-points">
              <strong>+{shown}</strong> {localized('pontos', 'points')}
            </p>
            <div className="gm-meter" aria-hidden="true">
              <span style={{ width: `${shown}%` }} />
            </div>
            <p className="gm-feedback-note">
              {localized(
                `Mais rara que ${beaten}% das ${valid.length} respostas possíveis.`,
                `Rarer than ${beaten}% of the ${valid.length} possible answers.`,
              )}
            </p>
          </>
        ) : (
          <p className="gm-feedback-note">
            {localized('Não cumpre a pergunta: vale zero.', 'It does not fit: zero points.')}
          </p>
        )}
        <div className="gm-feedback-rare">
          <span>{localized('As mais raras:', 'The rarest:')}</span>
          {valid.slice(0, 3).map((m) => (
            <span key={m.id} className="gm-feedback-mon">
              <img src={spriteUrl(m.id)} alt="" />
              {monName(m)}
            </span>
          ))}
        </div>
      </div>
      <button type="button" className="tb-button gm-next" onClick={onNext} autoFocus>
        {last ? localized('Ver resultado', 'See result') : localized('Próxima', 'Next')}
        <ArrowRight aria-hidden="true" />
      </button>
    </div>
  );
}

export default function PokrillionPage() {
  const { data, isError } = useGamesData();
  const day = todayKey();
  const key = `pokrillion:${day}`;

  const questions = useMemo(() => {
    if (!data) return null;
    const built = buildQuestions(data, day);
    const saved = loadState<SavedGame>(key);
    if (!saved) return built;
    const all = new Map(buildConditions(data).map((c) => [c.id, c] as const));
    const restored = saved.questions.map((ids) => ids.map((id) => all.get(id)));
    return restored.length === QUESTIONS && restored.every((q) => q.every(Boolean))
      ? restored.map((q): Question => ({ conditions: q as Condition[] }))
      : built;
  }, [data, day, key]);

  const [game, setGame] = useState<SavedGame | null>(null);
  /** The question whose answer is on screen, until "Next". */
  const [feedback, setFeedback] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (!questions) return;
    setGame(
      loadState<SavedGame>(key) ?? {
        questions: questions.map((q) => q.conditions.map((c) => c.id)),
        picks: Array(QUESTIONS).fill(null),
        done: false,
      },
    );
  }, [questions, key]);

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
  if (!data || !questions || !game)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );

  const points = (index: number) => {
    const pick = game.picks[index];
    const mon = pick?.ok ? data.byId.get(pick.id) : undefined;
    return mon ? questionRarity(mon, questions[index]) : 0;
  };
  const score = game.picks.reduce<number>((sum, _, i) => sum + points(i), 0);
  const right = game.picks.filter((p) => p?.ok).length;
  const next = game.picks.findIndex((p) => !p);
  const current = feedback ?? (next >= 0 ? next : null);
  const finished = game.done && feedback === null;
  const shownPick = feedback !== null ? game.picks[feedback] : null;
  const shownMon = shownPick ? data.byId.get(shownPick.id) : undefined;

  const answer = (mon: GameMon) => {
    if (next < 0) return;
    const picks = [...game.picks];
    picks[next] = { id: mon.id, ok: meets(questions[next], mon) };
    setGame({ ...game, picks, done: picks.every(Boolean) });
    setFeedback(next);
  };

  const share = async () => {
    const row = game.picks
      .map((pick, i) => {
        if (!pick?.ok) return '⬛';
        const value = points(i);
        return value >= 70 ? '🟪' : value >= 45 ? '🟦' : '🟩';
      })
      .join('');
    const text = `Pokrillion ${shortDate(day)}\n${row}\n${localized('Pontos', 'Points')} ${score}/${QUESTIONS * 100}\nadibdex.com/jogos/pokrillion`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o resultado:', 'Copy the result:'), text);
    }
  };

  const dotClass = (index: number) => {
    const pick = game.picks[index];
    if (!pick) return index === current ? ' is-current' : '';
    return pick.ok ? ` ${tier(points(index))}` : ' is-wrong';
  };

  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <GameHeader
          game="pokrillion"
          title="Pokrillion"
          tagline={localized('A resposta rara vale mais', 'Rare answers score more')}
          aside={shortDate(day)}
        />

        <p className="tb-note gm-intro">
          {localized(
            `${QUESTIONS} perguntas com muitas respostas certas e uma chance cada. Quanto menos lembrada a resposta, mais pontos; se não cumprir, vale zero.`,
            `${QUESTIONS} questions with many right answers and one shot each. The less remembered the answer, the more points; a wrong one scores zero.`,
          )}{' '}
          <GuideLink id="pokrillion" play />
        </p>

        <div className="gm-progress">
          <ol className="gm-dots" aria-label={localized('Progresso', 'Progress')}>
            {questions.map((q, i) => (
              <li
                key={q.conditions.map((c) => c.id).join('+')}
                className={`gm-dot${dotClass(i)}`}
                aria-current={i === current ? 'step' : undefined}
              >
                <span className="sr-only">
                  {localized(`Pergunta ${i + 1}`, `Question ${i + 1}`)}
                </span>
                <span aria-hidden="true">{i + 1}</span>
              </li>
            ))}
          </ol>
          <p className="gm-score" aria-live="polite">
            <strong>{score}</strong> {localized('pontos', 'points')}
          </p>
        </div>

        {current !== null && !finished && (
          <section className="tb-panel gm-stage" key={current}>
            <p className="gm-stage-count">
              {localized(
                `Pergunta ${current + 1} de ${QUESTIONS}`,
                `Question ${current + 1} of ${QUESTIONS}`,
              )}
            </p>
            <h3 className="gm-stage-prompt">
              <Prompt question={questions[current]} />
            </h3>
            <p className="gm-stage-total">
              {localized(
                `${questionAnswers(data.pokemon, questions[current]).length} respostas possíveis`,
                `${questionAnswers(data.pokemon, questions[current]).length} possible answers`,
              )}
            </p>
            {feedback !== null && shownPick && shownMon ? (
              <Feedback
                question={questions[feedback]}
                mon={shownMon}
                ok={shownPick.ok}
                valid={questionAnswers(data.pokemon, questions[feedback])}
                last={game.done}
                onNext={() => setFeedback(null)}
              />
            ) : (
              <GuessInput
                pool={data.pokemon}
                onPick={answer}
                placeholder={localized('Sua resposta', 'Your answer')}
                autoFocus={current > 0}
              />
            )}
          </section>
        )}

        {finished && (
          <>
            <section className="tb-panel gm-result gm-final">
              <p className="gm-final-score">
                <strong>{score}</strong>
                <span>/ {QUESTIONS * 100}</span>
              </p>
              <div className="gm-meter gm-meter--big" aria-hidden="true">
                <span style={{ width: `${score / QUESTIONS}%` }} />
              </div>
              <p>
                {localized(
                  `${right} de ${QUESTIONS} respostas certas. Volte amanhã para novas perguntas.`,
                  `${right} of ${QUESTIONS} right answers. Come back tomorrow for new questions.`,
                )}
              </p>
              <button type="button" className="tb-button" onClick={share}>
                {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
                {copied
                  ? localized('Resultado copiado', 'Result copied')
                  : localized('Compartilhar resultado', 'Share result')}
              </button>
            </section>

            <ol className="gm-questions">
              {questions.map((question, index) => {
                const pick = game.picks[index];
                const mon = pick ? data.byId.get(pick.id) : undefined;
                const state = pick?.ok ? ` ${tier(points(index))}` : ' is-wrong';
                return (
                  <li
                    key={question.conditions.map((c) => c.id).join('+')}
                    className={`gm-question${state}`}
                  >
                    <div className="gm-question-head">
                      <span className="gm-question-number" aria-hidden="true">
                        {index + 1}
                      </span>
                      <h3>
                        <span className="sr-only">
                          {localized(`Pergunta ${index + 1}:`, `Question ${index + 1}:`)}{' '}
                        </span>
                        <Prompt question={question} />
                      </h3>
                    </div>
                    {mon && (
                      <div className="gm-question-pick">
                        <img src={spriteUrl(mon.id)} alt="" />
                        <span className={pick?.ok ? undefined : 'gm-struck'}>{monName(mon)}</span>
                        <strong className="gm-question-points">
                          {pick?.ok ? (
                            `+${points(index)}`
                          ) : (
                            <>
                              <X aria-hidden="true" />
                              {localized('Não cumpre', 'Does not fit')}
                            </>
                          )}
                        </strong>
                      </div>
                    )}
                    <button
                      type="button"
                      className="tb-button tb-button--quiet gm-question-toggle"
                      aria-expanded={open === index}
                      onClick={() => setOpen(open === index ? null : index)}
                    >
                      {open === index
                        ? localized('Esconder respostas', 'Hide answers')
                        : localized('Ver respostas', 'See answers')}
                    </button>
                    {open === index && (
                      <div className="gm-answers">
                        <AnswerList
                          list={questionAnswers(data.pokemon, question)}
                          score={(m) => questionRarity(m, question)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )}

        <details className="gm-rules">
          <summary>{localized('Como os pontos são calculados', 'How points work')}</summary>
          <p>
            {localized(
              'Cada resposta certa vale a raridade dela, de 0 a 100: a mesma do Sudomon. Não depende do que outras pessoas responderam; mistura o quanto o Pokémon é conhecido (jogos em que apareceu, geração, se é inicial, lendário ou um ícone, uso no competitivo) com o quanto é fácil esquecer que ele cumpre a pergunta (tipo secundário, habilidade oculta, forma regional, peso, cor).',
              'Each right answer is worth its rarity, from 0 to 100: the same as Sudomon. It does not depend on what others answered; it mixes how well known the Pokémon is (games it appeared in, generation, starter, legendary or icon, competitive usage) with how easy it is to forget that it fits (secondary type, hidden ability, regional form, weight, color).',
            )}
          </p>
        </details>
        <GameGuide id="pokrillion" />
      </div>
    </PokedexFrame>
  );
}
