import type { MouseEvent } from 'react';
import { CircleHelp, Link2 } from 'lucide-react';
import { getSiteLanguage, localized } from '@/lib/language';
import { GUIDES, type GuideId } from '@/lib/guides';

/** "Como jogar": the rules of a game (or how the Team Builder works), below the page's tool. */
export function GameGuide({ id }: { id: GuideId }) {
  const text = GUIDES[id][getSiteLanguage()];
  return (
    <section className="tb-guide" aria-labelledby={`guide-${id}`}>
      <h3 id={`guide-${id}`} tabIndex={-1}>
        {text.heading}
      </h3>
      {text.sections.map((section) => (
        <div key={section.heading}>
          <h4>{section.heading}</h4>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.list && (
            <ul>
              {section.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}

/**
 * A short link in the page's intro that jumps to its guide at the bottom, so the rules are
 * found without scrolling past the whole tool.
 */
export function GuideLink({ id, play = false }: { id: GuideId; play?: boolean }) {
  const jump = (event: MouseEvent<HTMLAnchorElement>) => {
    const heading = document.getElementById(`guide-${id}`);
    if (!heading) return;
    // Scroll without touching the address: the Team Builder and the Nuzlocke keep it in sync.
    event.preventDefault();
    heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    heading.focus({ preventScroll: true });
  };
  return (
    <a href={`#guide-${id}`} className="tb-guide-link" onClick={jump}>
      <CircleHelp aria-hidden="true" />
      {play ? localized('Como jogar', 'How to play') : localized('Como funciona', 'How it works')}
    </a>
  );
}

/**
 * Where a team or run is kept: on this device and in the page address. A link copied earlier
 * keeps the old state, so it must be copied again after a change.
 */
export function SaveHint({ what }: { what: 'team' | 'run' }) {
  const text =
    what === 'team'
      ? localized(
          'O time fica salvo sozinho neste aparelho, sem login. Para abrir em outro aparelho ou mandar para alguém, use Copiar link. O link guarda o time do jeito que está na hora em que você copia: mudou alguma coisa, copie de novo.',
          'The team saves itself on this device, with no login. To open it on another device or send it to someone, use Copy link. The link keeps the team as it is when you copy it: changed something, copy it again.',
        )
      : localized(
          'A run fica salva sozinha neste aparelho, sem login. Para continuar em outro aparelho ou mostrar para alguém, use Copiar link. O link guarda a run do jeito que está na hora em que você copia: registrou algo novo, copie de novo.',
          'The run saves itself on this device, with no login. To continue on another device or show it to someone, use Copy link. The link keeps the run as it is when you copy it: logged something new, copy it again.',
        );
  return (
    <p className="tb-save-hint">
      <Link2 aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}
