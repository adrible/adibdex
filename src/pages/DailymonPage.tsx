import { useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { GuessInput } from '@/components/games/GuessInput';
import { ScopeSelect } from '@/components/games/ScopeSelect';
import { WhoResult } from '@/components/games/WhoResult';
import { localized } from '@/lib/language';
import { TYPE_TRANSLATIONS } from '@/lib/pokemon/constants';
import { REGION_LABELS, monName, spriteUrl, type EvolutionMethod } from '@/features/games/data';
import { shortDate } from '@/features/games/daily';
import { useWhoRound } from '@/features/games/useWhoRound';
import {
  compare,
  shareText,
  type Category,
  type Comparison,
  type Scope,
} from '@/features/games/whos-that';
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
  category: localized('Categoria', 'Category'),
  height: localized('Altura', 'Height'),
  weight: localized('Peso', 'Weight'),
};
const METHOD_LABELS: Record<EvolutionMethod, string> = {
  level: localized('Nível', 'Level'),
  stone: localized('Pedra', 'Stone'),
  trade: localized('Troca', 'Trade'),
  friendship: localized('Amizade', 'Friendship'),
  item: localized('Item', 'Item'),
  other: localized('Outro', 'Other'),
};
const CATEGORY_LABELS: Record<Category, string> = {
  legendary: localized('Lendário', 'Legendary'),
  mythical: localized('Mítico', 'Mythical'),
  'ultra-beast': localized('Ultracriatura', 'Ultra Beast'),
  paradox: localized('Paradoxo', 'Paradox'),
  pseudo: localized('Pseudolendário', 'Pseudo legendary'),
  starter: localized('Inicial', 'Starter'),
  fossil: localized('Fóssil', 'Fossil'),
  baby: localized('Bebê', 'Baby'),
  common: localized('Comum', 'Common'),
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
    case 'evolution': {
      const methods = item.value as EvolutionMethod[];
      return methods.length
        ? methods.map((m) => METHOD_LABELS[m]).join(' / ')
        : localized('Não evoluiu', 'Not evolved');
    }
    case 'category':
      return CATEGORY_LABELS[item.value as Category];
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
            'Cada palpite vira pistas sobre o Pokémon secreto: tipos, região, estágio, como evoluiu, categoria, altura e peso. Formas regionais também podem ser a resposta. São 8 tentativas.',
            'Each guess turns into clues about the secret Pokémon: types, region, stage, how it evolved, category, height and weight. Regional forms can be the answer too. 8 tries.',
          )}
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
