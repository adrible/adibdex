import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, RefreshCw, Share2 } from 'lucide-react';
import { TypeBadge } from '@/components/TypeBadge';
import { localized } from '@/lib/language';
import { monName, spriteUrl, type GameMon } from '@/features/games/data';
import type { WhoRound } from '@/features/games/useWhoRound';

/** End of a "Quem é esse Pokémon?" or Dailymon round: the answer, sharing and a free round. */
export function WhoResult({
  round,
  target,
  free,
  shareText,
  onPlayFree,
  onBack,
}: {
  round: WhoRound;
  target: GameMon;
  free: boolean;
  /** The text copied by "Share result" (daily rounds only). */
  shareText: string;
  onPlayFree: () => void;
  onBack: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(localized('Copie o resultado:', 'Copy the result:'), shareText);
    }
  };
  return (
    <section className="tb-panel gm-result">
      <div className="gm-reveal">
        <img src={spriteUrl(target.id)} alt="" />
        <div>
          <h3>
            {round.won
              ? localized(`Acertou: ${monName(target)}!`, `Got it: ${monName(target)}!`)
              : localized(`Era ${monName(target)}.`, `It was ${monName(target)}.`)}
          </h3>
          <div className="tb-types">
            {target.types.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </div>
          <Link to={`/pokemon/${target.id}/`} className="tb-inline-link">
            {localized('ver na Pokédex', 'see in the Pokédex')}
          </Link>
        </div>
      </div>
      <div className="gm-result-actions">
        {!free && (
          <button type="button" className="tb-button" onClick={share}>
            {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
            {copied
              ? localized('Resultado copiado', 'Result copied')
              : localized('Compartilhar resultado', 'Share result')}
          </button>
        )}
        <button type="button" className="tb-button" onClick={onPlayFree}>
          <RefreshCw aria-hidden="true" />
          {localized('Jogar outro (livre)', 'Play another (free)')}
        </button>
        {free && (
          <button type="button" className="tb-button" onClick={onBack}>
            {localized('Voltar ao desafio do dia', "Back to today's challenge")}
          </button>
        )}
      </div>
    </section>
  );
}
