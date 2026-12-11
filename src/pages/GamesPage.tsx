import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Grid3x3,
  HelpCircle,
  Search,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { PokedexFrame } from '@/components/PokedexFrame';
import { GameGuide, GuideLink } from '@/components/GameGuide';
import { localized } from '@/lib/language';
import { loadState, todayKey } from '@/features/games/daily';
import { spriteUrl } from '@/features/games/data';
import type { GameId } from '@/features/games/meta';
import { GameIcon } from '@/components/games/GameIcon';
import './teambuilder.css';
import './games.css';

interface GameCard {
  to?: string;
  icon: typeof Grid3x3;
  /** Shows the game's sticker, when it has one. */
  game?: GameId;
  title: string;
  text: string;
  /** Keys of today's saved games; the card shows "done" when any is finished. */
  dailyKeys?: string[];
  /** HSL triplet for the card's icon tile and border. */
  accent: string;
  sprites: number[];
}

export default function GamesPage() {
  const day = todayKey();
  const games: GameCard[] = [
    {
      to: '/jogos/sudomon/',
      icon: Grid3x3,
      game: 'sudomon',
      accent: '174 60% 34%',
      sprites: [201, 132, 25],
      title: 'Sudomon',
      text: localized(
        'Grade 3 × 3: um Pokémon para cada cruzamento de condições. Quanto menos lembrado, mais raro. Modos normal e difícil.',
        '3 × 3 grid: one Pokémon for each pair of conditions. The less remembered, the rarer. Normal and hard modes.',
      ),
      dailyKeys: [`sudomon:${day}:normal`, `sudomon:${day}:hard`],
    },
    {
      to: '/jogos/quem-e-esse-pokemon/',
      icon: HelpCircle,
      game: 'quem-e',
      accent: '38 90% 46%',
      sprites: [92, 570, 778],
      title: localized('Quem é esse Pokémon?', "Who's that Pokémon?"),
      text: localized(
        'Descubra o Pokémon pela silhueta, que começa bem de perto e se afasta a cada erro. Na Nacional ou numa região.',
        'Find the Pokémon from its silhouette, which starts very close and zooms out at each miss. National or one region.',
      ),
      dailyKeys: [`quem-e:${day}:silhueta:nacional`],
    },
    {
      to: '/jogos/dailymon/',
      icon: Search,
      game: 'dailymon',
      accent: '330 65% 48%',
      sprites: [133, 132, 201],
      title: 'Dailymon',
      text: localized(
        'Um Pokémon secreto por dia: cada palpite revela pistas de tipos, região, estágio, altura, peso e número. Na Nacional ou numa região.',
        'One secret Pokémon a day: each guess reveals clues on types, region, stage, height, weight and number. National or one region.',
      ),
      // Saved under the name it had as a mode of "Quem é esse Pokémon?".
      dailyKeys: [`quem-e:${day}:dados:nacional`],
    },
    {
      to: '/jogos/pokrillion/',
      icon: Trophy,
      game: 'pokrillion',
      accent: '275 55% 50%',
      sprites: [235, 352, 479],
      title: 'Pokrillion',
      text: localized(
        'Seis perguntas com muitas respostas certas e uma chance cada: quanto mais rara a resposta, mais pontos.',
        'Six questions with many right answers and one shot each: the rarer the answer, the more points.',
      ),
      dailyKeys: [`pokrillion:${day}`],
    },
    {
      to: '/jogos/tic-poke-toe/',
      icon: Users,
      game: 'tic-poke-toe',
      accent: '212 70% 46%',
      sprites: [106, 107, 237],
      title: 'Tic Poke Toe',
      text: localized(
        'Jogo da velha de Pokémon: Vermelho contra Azul numa grade do Sudomon. Três em linha vence; se der velha, ganha quem deu as respostas mais raras.',
        'Pokémon tic-tac-toe: Red against Blue on a Sudomon grid. Three in a row wins; in a tie, the rarer answers win.',
      ),
    },
    {
      to: '/jogos/mestre-pokemon/',
      icon: Swords,
      game: 'mestre',
      accent: '0 70% 48%',
      sprites: [448, 445, 149],
      title: 'Mestre Pokémon',
      text: localized(
        'Será que você consegue virar um Mestre Pokémon? Monte o time com escolhas aleatórias e veja até onde ele chega: ginásios, Elite Four e campeão.',
        'Can you become a Pokémon Master? Build a team from random picks and see how far it goes: gyms, Elite Four and champion.',
      ),
      dailyKeys: [
        'kanto',
        'johto',
        'hoenn',
        'sinnoh',
        'unova',
        'kalos',
        'alola',
        'galar',
        'paldea',
        'nacional',
      ].map((r) => `mestre:${day}:${r}`),
    },
  ];
  const done = (keys?: string[]) =>
    keys?.some((key) => {
      const saved = loadState<{ done?: boolean; started?: boolean }>(key);
      return saved?.done || saved?.started;
    }) ?? false;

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
          <h2>{localized('Jogos diários', 'Daily games')}</h2>
        </div>
        <p className="tb-note">
          {localized(
            'Desafios novos todo dia à meia-noite (horário de Brasília), iguais para todo mundo. O progresso fica salvo neste aparelho.',
            'New challenges every day at midnight (Brasília time), the same for everyone. Progress is saved on this device.',
          )}{' '}
          <GuideLink id="jogos" />
        </p>
        <ul className="gm-hub">
          {games.map(({ to, icon: Icon, title, text, dailyKeys, accent, sprites, game }) => {
            const body = (
              <>
                <span className={`gm-hub-icon${game ? ' has-sticker' : ''}`} aria-hidden="true">
                  {game ? <GameIcon game={game} /> : <Icon />}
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
                <span className="gm-hub-status">
                  {!to ? (
                    <>
                      <Clock aria-hidden="true" />
                      {localized('Em breve', 'Soon')}
                    </>
                  ) : done(dailyKeys) ? (
                    <>
                      <CheckCircle2 aria-hidden="true" />
                      {localized('Feito hoje', 'Done today')}
                    </>
                  ) : (
                    localized('Jogar', 'Play')
                  )}
                </span>
              </>
            );
            return (
              <li key={title}>
                {to ? (
                  <Link
                    to={to}
                    className="gm-hub-card"
                    style={{ '--accent': accent } as CSSProperties}
                  >
                    {body}
                  </Link>
                ) : (
                  <div
                    className="gm-hub-card gm-hub-card--soon"
                    style={{ '--accent': accent } as CSSProperties}
                    aria-disabled="true"
                  >
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <GameGuide id="jogos" />
      </div>
    </PokedexFrame>
  );
}
