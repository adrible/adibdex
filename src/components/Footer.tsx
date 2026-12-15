import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { VERSION_INFO } from '@/lib/version';
import { localized } from '@/lib/language';
import { INFO_PATHS } from '@/lib/site-info';
import { GUIDES_PATH } from '@/lib/articles';
import { FeedbackLink } from '@/components/FeedbackDialog';

export function Footer() {
  return (
    <footer className="mt-12 pb-6 text-center">
      <nav className="footer-links" aria-label={localized('Informações', 'Information')}>
        <Link to={`${GUIDES_PATH}/`}>{localized('Guias', 'Guides')}</Link>
        <Link to={`${INFO_PATHS.sobre}/`}>{localized('Sobre', 'About')}</Link>
        <Link to={`${INFO_PATHS.contato}/`}>{localized('Contato', 'Contact')}</Link>
        <Link to={`${INFO_PATHS.privacidade}/`}>{localized('Privacidade', 'Privacy')}</Link>
        <FeedbackLink className="footer-feedback">
          <Mail aria-hidden="true" />
          {localized('Enviar feedback', 'Send feedback')}
        </FeedbackLink>
      </nav>
      <span className="footer-version">v{VERSION_INFO.version}</span>
    </footer>
  );
}
