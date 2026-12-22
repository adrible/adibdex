import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/night.css';
import { watchInstallPrompt } from './lib/install-app';
import { getSiteLanguage } from './lib/language';

watchInstallPrompt();
document.documentElement.lang = getSiteLanguage() === 'pt' ? 'pt-BR' : 'en';
createRoot(document.getElementById('root')!).render(<App />);
