import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { localized } from '@/lib/language';
import { GAME_META, type GameId } from '@/features/games/meta';
import { GameIcon } from './GameIcon';

/** Top of every game page: back to the hub, the game's colored icon, title, tagline and date. */
export function GameHeader({
  game,
  title,
  tagline,
  aside,
}: {
  game: GameId;
  title: string;
  tagline: string;
  /** Usually the date of the daily challenge. */
  aside?: ReactNode;
}) {
  const { accent, sticker } = GAME_META[game];
  return (
    <header className="gm-hero" style={{ '--accent': accent } as CSSProperties}>
      <Link
        to="/jogos/"
        className="tb-button tb-back"
        aria-label={localized('Jogos', 'Games')}
        title={localized('Jogos', 'Games')}
      >
        <ArrowLeft aria-hidden="true" />
      </Link>
      <span className={`gm-hero-icon${sticker ? ' has-sticker' : ''}`} aria-hidden="true">
        <GameIcon game={game} />
      </span>
      <div className="gm-hero-text">
        <h2>{title}</h2>
        <p>{tagline}</p>
      </div>
      {aside && <span className="gm-hero-aside">{aside}</span>}
    </header>
  );
}
