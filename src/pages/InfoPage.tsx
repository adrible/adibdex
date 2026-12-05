import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { getSiteLanguage, localized } from '@/lib/language';
import { FeedbackLink } from '@/components/FeedbackDialog';
import { CONTACT_EMAIL, INFO_PAGES, type InfoPageId } from '@/lib/site-info';
import './info-page.css';

export default function InfoPage({ page }: { page: InfoPageId }) {
  const text = INFO_PAGES[page][getSiteLanguage()];
  return (
    <PokedexFrame>
      <article className="info-page">
        <Link to="/" className="info-back">
          <ArrowLeft aria-hidden="true" />
          {localized('Início', 'Home')}
        </Link>
        <h2>{text.title}</h2>
        <p className="info-intro">{text.intro}</p>
        {text.sections.map((section) => (
          <section key={section.heading}>
            <h3>{section.heading}</h3>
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
            {section.links && (
              <ul className="info-links">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <FeedbackLink className="info-feedback">
          <Mail aria-hidden="true" />
          {localized('Enviar feedback', 'Send feedback')}
          <span>{CONTACT_EMAIL}</span>
        </FeedbackLink>
      </article>
    </PokedexFrame>
  );
}
