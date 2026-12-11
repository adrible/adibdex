import { useState } from 'react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { GameHeader } from '@/components/games/GameHeader';
import { GuessInput } from '@/components/games/GuessInput';
import { ScopeSelect } from '@/components/games/ScopeSelect';
import { WhoResult } from '@/components/games/WhoResult';
import { localized } from '@/lib/language';
import { artworkUrl, monName, spriteUrl, type GameMon } from '@/features/games/data';
import { shortDate } from '@/features/games/daily';
import { useSilhouetteOrigin } from '@/features/games/useSilhouetteOrigin';
import { useWhoRound } from '@/features/games/useWhoRound';
import { SILHOUETTE_ZOOM, shareText, zoomOrigin, type Scope } from '@/features/games/whos-that';
import './teambuilder.css';
import './games.css';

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
  const [scope, setScope] = useState<Scope>('nacional');
  const { isError, day, key, pool, current, target, guessed, tries, free, guess, ...actions } =
    useWhoRound('silhueta', scope);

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

  const misses = current.guesses.filter((id) => id !== target.id).length;
  const level = current.done
    ? SILHOUETTE_ZOOM.length - 1
    : Math.min(misses, SILHOUETTE_ZOOM.length - 1);
  const seed = free ? `free:${current.target}` : key;

  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <GameHeader
          game="quem-e"
          title={localized('Quem é esse Pokémon?', "Who's that Pokémon?")}
          tagline={localized('Pela silhueta', 'By silhouette')}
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
            'A silhueta começa bem de perto e se afasta a cada erro. São 5 tentativas.',
            'The silhouette starts very close and zooms out at each miss. 5 tries.',
          )}{' '}
          <GuideLink id="quem-e-esse-pokemon" play />
        </p>

        <Silhouette
          // A new element per round: the next Pokémon never shows up revealed while it loads.
          key={`${seed}:${target.id}`}
          target={target}
          seed={seed}
          level={level}
          done={current.done}
        />

        {!current.done && (
          <section className="tb-panel gm-ask">
            <GuessInput
              pool={pool}
              used={new Set(current.guesses)}
              onPick={guess}
              placeholder={localized('Quem é?', 'Who is it?')}
              hideSprites
            />
          </section>
        )}

        {guessed.some((m) => m.id !== target.id) && (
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
          <WhoResult
            round={current}
            target={target}
            free={free}
            shareText={shareText({ mode: 'silhueta', day, scope, ...current })}
            onPlayFree={actions.playFree}
            onBack={actions.backToDaily}
          />
        )}
        <GameGuide id="quem-e-esse-pokemon" />
      </div>
    </PokedexFrame>
  );
}
