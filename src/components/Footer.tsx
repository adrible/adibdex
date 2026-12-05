import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { VERSION_INFO } from '@/lib/version';
import { localized } from '@/lib/language';
import { FEEDBACK_MAILTO, INFO_PATHS } from '@/lib/site-info';

export function Footer() {
  return (
    <footer className="mt-12 pb-6 text-center">
      <nav className="footer-links" aria-label={localized('Informações', 'Information')}>
        <Link to={INFO_PATHS.sobre}>{localized('Sobre', 'About')}</Link>
        <Link to={INFO_PATHS.privacidade}>{localized('Privacidade', 'Privacy')}</Link>
        <a className="footer-feedback" href={FEEDBACK_MAILTO}>
          <Mail aria-hidden="true" />
          {localized('Enviar feedback', 'Send feedback')}
        </a>
      </nav>
      <span className="footer-version">v{VERSION_INFO.version}</span>
    </footer>
  );
}
