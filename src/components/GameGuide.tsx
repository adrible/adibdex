import { getSiteLanguage } from '@/lib/language';
import { GUIDES, type GuideId } from '@/lib/guides';

/** "Como jogar": the rules of a game (or how the Team Builder works), below the page's tool. */
export function GameGuide({ id }: { id: GuideId }) {
  const text = GUIDES[id][getSiteLanguage()];
  return (
    <section className="tb-guide" aria-labelledby={`guide-${id}`}>
      <h3 id={`guide-${id}`}>{text.heading}</h3>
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
