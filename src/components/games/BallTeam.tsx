import { Sparkles } from 'lucide-react';
import { TypeBadge } from '@/components/TypeBadge';
import { localized } from '@/lib/language';
import { monName, shinySpriteUrl, spriteUrl, type GameMon } from '@/features/games/data';

/**
 * A tilted Poké Ball, as in the team link preview: red top, white bottom, the band rising to
 * the right. Soft colors (faded when the slot is empty) so the Pokémon on it stands out.
 */
export function Ball({ faded }: { faded: boolean }) {
  return (
    <svg className="gm-ball" viewBox="-50 -50 100 100" aria-hidden="true">
      <g transform="rotate(-20)" opacity={faded ? 0.15 : 0.45}>
        <circle r="47" fill="#f6f6f0" />
        <path d="M -47 0 A 47 47 0 0 1 47 0 Z" fill="#e3350d" />
        <rect x="-47" y="-4.2" width="94" height="8.4" fill="#1c1c22" />
        <circle r="47" fill="none" stroke="#1c1c22" strokeWidth="3" />
        <circle r="13.5" fill="#1c1c22" />
        <circle r="8" fill="#f6f6f0" />
      </g>
    </svg>
  );
}

/**
 * The team in Poké Balls; empty slots keep a faded ball with their number. Filled slots show
 * the Pokémon's name and types, in small badges that fit the slot's width.
 */
export function BallTeam({
  team,
  size = 6,
  label,
  shiny,
  marked,
  small,
}: {
  team: GameMon[];
  size?: number;
  label: string;
  /** Members that came shiny. */
  shiny?: number[];
  /** Members to point out (the engine's picks that differ from the player's). */
  marked?: number[];
  /** Smaller balls, six in a row (the engine's team). */
  small?: boolean;
}) {
  return (
    <ol className={`gm-ball-team${small ? ' gm-ball-team--small' : ''}`} aria-label={label}>
      {Array.from({ length: size }, (_, i) => {
        const mon = team[i];
        const isShiny = !!mon && !!shiny?.includes(mon.id);
        return (
          <li
            key={mon ? mon.id : `empty-${i}`}
            className={
              [mon && 'is-filled', mon && marked?.includes(mon.id) && 'is-marked']
                .filter(Boolean)
                .join(' ') || undefined
            }
          >
            <span className="gm-ball-slot">
              <Ball faded={!mon} />
              {mon ? (
                <>
                  <img src={isShiny ? shinySpriteUrl(mon.id) : spriteUrl(mon.id)} alt="" />
                  {isShiny && (
                    <Sparkles className="gm-shiny-mark" aria-label={localized('Shiny', 'Shiny')} />
                  )}
                </>
              ) : (
                <span className="gm-ball-number" aria-hidden="true">
                  {i + 1}
                </span>
              )}
            </span>
            {mon && (
              <>
                <span className="gm-ball-name">{monName(mon)}</span>
                <span className="gm-ball-types">
                  {mon.types.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                </span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
