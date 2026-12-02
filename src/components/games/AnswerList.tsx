import { localized } from '@/lib/language';
import { monName, spriteUrl, type GameMon } from '@/features/games/data';

/** Possible answers after a round: the rarest and the most common, with their rarity. */
export function AnswerList({ list, score }: { list: GameMon[]; score: (m: GameMon) => number }) {
  const shown = list.length > 12 ? [...list.slice(0, 8), ...list.slice(-4)] : list;
  return (
    <>
      <p className="tb-note">
        {localized(`${list.length} respostas possíveis.`, `${list.length} possible answers.`)}
        {list.length > 12 &&
          localized(' As mais raras e as mais comuns:', ' The rarest and the most common:')}
      </p>
      <ul className="gm-answer-list">
        {shown.map((mon) => (
          <li key={mon.id}>
            <img src={spriteUrl(mon.id)} alt="" loading="lazy" />
            <span>{monName(mon)}</span>
            <small>{score(mon)}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
