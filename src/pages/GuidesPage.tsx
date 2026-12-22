import { useEffect, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronRight } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { getSiteLanguage, localized } from '@/lib/language';
import { spriteUrl } from '@/features/games/data';
import {
  ARTICLES,
  GUIDES_INDEX,
  GUIDES_PATH,
  articlePath,
  findArticle,
  type Article,
} from '@/lib/articles';
import NotFound from './NotFound';
import './teambuilder.css';
import './games.css';
import './info-page.css';

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(localized('pt-BR', 'en-US'), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function PageTop({ to, label, title }: { to: string; label: string; title: string }) {
  return (
    <div className="tb-top">
      <Link to={to} className="tb-button tb-back" aria-label={label} title={label}>
        <ArrowLeft aria-hidden="true" />
      </Link>
      <h2>{title}</h2>
    </div>
  );
}

function GuideCards({ articles }: { articles: Article[] }) {
  const language = getSiteLanguage();
  return (
    <ul className="gm-hub">
      {articles.map((article) => (
        <li key={article.slug}>
          <Link
            to={`${articlePath(article.slug)}/`}
            className="gm-hub-card"
            style={{ '--accent': '352 62% 42%' } as CSSProperties}
          >
            <span className="gm-hub-icon" aria-hidden="true">
              <BookOpen />
            </span>
            <span className="gm-hub-text">
              <strong>{article[language].title}</strong>
              <small>{article[language].summary}</small>
              <span className="gm-hub-sprites" aria-hidden="true">
                {article.sprites.map((id) => (
                  <img key={id} src={spriteUrl(id)} alt="" loading="lazy" />
                ))}
              </span>
            </span>
            <span className="gm-hub-status">{localized('Ler', 'Read')}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function GuidesIndex() {
  const text = GUIDES_INDEX[getSiteLanguage()];
  return (
    <div className="tb-page gm-page">
      <PageTop to="/" label={localized('Início', 'Home')} title={text.title} />
      <p className="tb-note">{text.intro}</p>
      <GuideCards articles={ARTICLES} />
    </div>
  );
}

function GuideArticle({ article }: { article: Article }) {
  const language = getSiteLanguage();
  const text = article[language];
  const others = ARTICLES.filter((other) => other.slug !== article.slug);
  return (
    <div className="tb-page gm-page">
      <PageTop
        to={`${GUIDES_PATH}/`}
        label={localized('Todos os guias', 'All guides')}
        title={localized('Guias', 'Guides')}
      />
      <article className="info-page guide-article">
        <h2 className="guide-title">{text.title}</h2>
        <p className="guide-updated">
          {localized('Atualizado em', 'Updated on')}{' '}
          <time dateTime={article.updated}>{formatDate(article.updated)}</time>
        </p>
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
          </section>
        ))}
        <section>
          <h3>{localized('Na AdibDex', 'On AdibDex')}</h3>
          <ul className="guide-related">
            {article.related.map((link) => (
              <li key={link.path}>
                <Link to={link.path}>
                  {link[language]}
                  <ChevronRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <h3 className="guide-others">{localized('Outros guias', 'More guides')}</h3>
      <GuideCards articles={others} />
    </div>
  );
}

export default function GuidesPage() {
  const { slug } = useParams();
  // A guide always opens at its title, even when picked from the bottom of the list or of
  // another guide.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);
  if (!slug) {
    return (
      <PokedexFrame>
        <GuidesIndex />
      </PokedexFrame>
    );
  }
  const article = findArticle(slug);
  if (!article) return <NotFound />;
  return (
    <PokedexFrame>
      <GuideArticle key={article.slug} article={article} />
    </PokedexFrame>
  );
}
