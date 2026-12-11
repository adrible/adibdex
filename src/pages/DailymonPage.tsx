import { useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { GuessInput } from '@/components/games/GuessInput';
import { ScopeSelect } from '@/components/games/ScopeSelect';
import { WhoResult } from '@/components/games/WhoResult';
import { localized } from '@/lib/language';
import { TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import { REGION_LABELS, monName, spriteUrl, type EvolutionMethod } from '@/features/games/data';
import { shortDate } from '@/features/games/daily';
import { useWhoRound } from '@/features/games/useWhoRound';
import { compare, shareText, type Comparison, type Scope } from '@/features/games/whos-that';
import './teambuilder.css';
import './games.css';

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
  evolution: localized('Evoluiu por', 'Evolved by'),
  height: localized('Altura', 'Height'),
  weight: localized('Peso', 'Weight'),
  number: localized('Nº', 'No.'),
};
const METHOD_LABELS: Record<EvolutionMethod, string> = {
  level: localized('Nível', 'Level'),
  stone: localized('Pedra', 'Stone'),
  trade: localized('Troca', 'Trade'),
  friendship: localized('Amizade', 'Friendship'),
  item: localized('Item', 'Item'),
  other: localized('Outro', 'Other'),
};
/** The swatch beside a type clue. */
function clueDot(item: Comparison) {
  if (item.value && (item.key === 'type1' || item.key === 'type2'))
    return `var(--type-${item.value})`;
  return null;
}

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
    case 'evolution': {
      const methods = item.value as EvolutionMethod[];
      // A basic Pokémon did not evolve from anything: a dash, like an empty second type.
      return methods.length ? methods.map((m) => METHOD_LABELS[m]).join(' / ') : '—';
    }
    case 'number':
      return `#${String(item.value).padStart(4, '0')}`;
  }
}

export default function DailymonPage() {
  const [scope, setScope] = useState<Scope>('nacional');
  const { isError, day, pool, current, target, guessed, tries, free, guess, ...actions } =
    useWhoRound('dados', scope);

  if (isError)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page">
          <p>{localized('Não foi possível carregar o jogo.', 'Could not load the game.')}</p>
        </div>
      </PokedexFrame>
    );
  if (!current || !target)
    return (
      <PokedexFrame>
        <div className="tb-page gm-page" aria-busy="true">
          <p className="tb-note">{localized('Carregando…', 'Loading…')}</p>
        </div>
      </PokedexFrame>
    );

  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <GameHeader
          game="dailymon"
          title="Dailymon"
          tagline={localized(
            'Um Pokémon por dia, descoberto pelas pistas',
            'One Pokémon a day, found through clues',
          )}
          aside={free ? localized('livre', 'free') : shortDate(day)}
        />

        <div className="tb-toolbar">
          <div className="tb-settings">
            <ScopeSelect value={scope} onChange={setScope} />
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
          {localized(
            'Cada palpite vira pistas sobre o Pokémon secreto: tipos, região, estágio, como evoluiu, altura, peso e número na Pokédex. Qualquer Pokémon pode ser a resposta, inclusive formas regionais, Megas e Gigantamax. São 8 tentativas.',
            'Each guess turns into clues about the secret Pokémon: types, region, stage, how it evolved, height, weight and Pokédex number. Any Pokémon can be the answer, including regional forms, Megas and Gigantamax. 8 tries.',
          )}{' '}
          <GuideLink id="dailymon" play />
        </p>

        {guessed.length > 0 && (
          <>
            <p className="gm-legend" aria-hidden="true">
              <span>
                <i className="is-match" />
                {localized('igual', 'same')}
              </span>
              <span>
                <i className="is-close" />
                {localized(
                  'tipo na outra posição / evolução em parte igual',
                  'type in the other slot / evolution partly the same',
                )}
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
              {guessed.map((mon) => (
                <li key={mon.id} className="gm-clue">
                  <span className="gm-clue-mon">
                    <img src={spriteUrl(mon.id)} alt="" />
                    <span>{monName(mon)}</span>
                  </span>
                  {compare(mon, target).map((item) => (
                    <span key={item.key} className={`gm-clue-tile is-${item.verdict}`}>
                      <small>{COLUMNS[item.key]}</small>
                      <strong>
                        {clueDot(item) && (
                          <span
                            className="gm-type-dot"
                            style={{ '--dot': clueDot(item) } as CSSProperties}
                            aria-hidden="true"
                          />
                        )}
                        <span className="gm-clue-text">{cellText(item)}</span>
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

        {!current.done && (
          <section className="tb-panel gm-ask">
            <GuessInput
              pool={pool}
              used={new Set(current.guesses)}
              onPick={guess}
              placeholder={localized('Quem é?', 'Who is it?')}
            />
          </section>
        )}

        {current.done && (
          <WhoResult
            round={current}
            target={target}
            free={free}
            shareText={shareText({ mode: 'dados', day, scope, ...current })}
            onPlayFree={actions.playFree}
            onBack={actions.backToDaily}
          />
        )}
        <GameGuide id="dailymon" />
      </div>
    </PokedexFrame>
  );
}
