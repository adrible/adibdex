import { monName, spriteUrl, type GameMon } from '@/features/games/data';

/**
 * A tilted Poké Ball, as in the team link preview: red top, white bottom, the band rising to
 * the right. Soft colors (faded when the slot is empty) so the Pokémon on it stands out.
 */
function Ball({ faded }: { faded: boolean }) {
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

/** The team in Poké Balls; empty slots keep a faded ball with their number. */
export function BallTeam({
  team,
  size = 6,
  label,
}: {
  team: GameMon[];
  size?: number;
  label: string;
}) {
  return (
    <ol className="gm-ball-team" aria-label={label}>
      {Array.from({ length: size }, (_, i) => {
        const mon = team[i];
        return (
          <li key={mon ? mon.id : `empty-${i}`} className={mon ? 'is-filled' : undefined}>
            <span className="gm-ball-slot">
              <Ball faded={!mon} />
              {mon ? (
                <img src={spriteUrl(mon.id)} alt="" />
              ) : (
                <span className="gm-ball-number" aria-hidden="true">
                  {i + 1}
                </span>
              )}
            </span>
            {mon && <span className="gm-ball-name">{monName(mon)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
