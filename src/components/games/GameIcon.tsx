import { useState } from 'react';
import { GAME_META, type GameId } from '@/features/games/meta';

/** A game's icon: a sticker (Master Ball, Pikachu's silhouette) or a symbol. */
export function GameIcon({ game }: { game: GameId }) {
  const { icon: Icon, sticker, silhouette } = GAME_META[game];
  const [failed, setFailed] = useState(false);
  if (sticker && !failed)
    return (
      <img
        className={`gm-sticker${silhouette ? ' is-silhouette' : ''}`}
        src={sticker}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  return <Icon />;
}
