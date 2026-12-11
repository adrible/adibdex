import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calculator, Skull } from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { localized } from '@/lib/language';
import { spriteUrl } from '@/features/games/data';
import './teambuilder.css';
import './games.css';
import './extras.css';

const TOOLS = [
  {
    to: '/extras/nuzlocke/',
    icon: Skull,
    accent: '352 62% 42%',
    sprites: [1, 16, 19],
    title: 'Nuzlocke Tracker',
    text: localized(
      'Registre o encontro de cada rota, de Kanto a Paldea, marque quem está Vivo, Na Box ou foi Derrotado e mande os sobreviventes para o Team Builder. Salvo no link, sem login.',
      'Log the encounter of each route, from Kanto to Paldea, mark who is Alive, In Box or Fainted and send the survivors to the Team Builder. Saved in the link, no login.',
    ),
  },
  {
    to: '/extras/captura/',
    icon: Calculator,
    accent: '200 70% 38%',
    sprites: [150, 144, 249],
    title: localized('Calculadora de Captura', 'Catch Rate Calculator'),
    text: localized(
      'Jogo, nível, HP restante e status: veja a chance exata de cada Poké Ball que existe no jogo, uma por linha, com a fórmula da geração.',
      'Game, level, remaining HP and status: see the exact chance of every Poké Ball in the game, one per row, with that generation’s formula.',
    ),
  },
];

export default function ExtrasPage() {
  return (
    <PokedexFrame>
      <div className="tb-page gm-page">
        <div className="tb-top">
          <Link
            to="/"
            className="tb-button tb-back"
            aria-label={localized('Início', 'Home')}
            title={localized('Início', 'Home')}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h2>Extras</h2>
        </div>
        <p className="tb-note">
          {localized(
            'Ferramentas para quem está jogando os jogos principais: acompanhe um desafio Nuzlocke e descubra qual Poké Ball usar.',
            'Tools for playing the main games: track a Nuzlocke challenge and find out which Poké Ball to throw.',
          )}{' '}
          <GuideLink id="extras" />
        </p>
        <ul className="gm-hub">
          {TOOLS.map(({ to, icon: Icon, accent, sprites, title, text }) => (
            <li key={to}>
              <Link to={to} className="gm-hub-card" style={{ '--accent': accent } as CSSProperties}>
                <span className="gm-hub-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="gm-hub-text">
                  <strong>{title}</strong>
                  <small>{text}</small>
                  <span className="gm-hub-sprites" aria-hidden="true">
                    {sprites.map((id) => (
                      <img key={id} src={spriteUrl(id)} alt="" loading="lazy" />
                    ))}
                  </span>
                </span>
                <span className="gm-hub-status">{localized('Abrir', 'Open')}</span>
              </Link>
            </li>
          ))}
        </ul>
        <GameGuide id="extras" />
      </div>
    </PokedexFrame>
  );
}
