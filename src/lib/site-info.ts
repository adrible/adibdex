// Text of the "Sobre" and "Privacidade" pages. Shared by the app (src/pages/InfoPage.tsx) and the
// build script that prerenders them (scripts/generate-metadata-pages.mjs), so keep this file free
// of '@/' imports and browser APIs.

export const CONTACT_EMAIL = 'contato@adibdex.com';
export const FEEDBACK_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Feedback sobre a AdibDex')}`;
export const PRIVACY_UPDATED = '2026-12-05';

export type InfoPageId = 'sobre' | 'privacidade' | 'contato';

export interface InfoLink {
  label: string;
  href: string;
}

export interface InfoSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
  links?: InfoLink[];
}

export interface InfoPageText {
  title: string;
  /** Meta description: must differ from every other page. */
  description: string;
  intro: string;
  sections: InfoSection[];
}

export const INFO_PATHS: Record<InfoPageId, string> = {
  sobre: '/sobre',
  privacidade: '/privacidade',
  contato: '/contato',
};

const updatedPt = '5 de dezembro de 2026';
const updatedEn = 'December 5, 2026';

export const INFO_PAGES: Record<InfoPageId, { pt: InfoPageText; en: InfoPageText }> = {
  sobre: {
    pt: {
      title: 'Sobre a AdibDex',
      description:
        'Conheça a AdibDex: uma Pokédex brasileira com visual de aparelho, Team Builder e jogos diários de Pokémon. Saiba de onde vêm os dados e como enviar sugestões.',
      intro:
        'A AdibDex é uma Pokédex feita no Brasil, pensada para consulta rápida no celular e no computador, com o visual de um aparelho Pokédex. É um projeto independente e gratuito de Adib.',
      sections: [
        {
          heading: 'O que tem no site',
          paragraphs: [],
          list: [
            'Pokédex Nacional completa, com fichas de cada Pokémon: tipos, fraquezas, atributos, habilidades, ataques por jogo e linha evolutiva.',
            'Catálogos por geração, formas regionais, Mega Evoluções, formas Primal e Gigantamax.',
            'Team Builder com modo casual (qualquer jogo) e competitivo (Pokémon Champions), com análise de fraquezas, cobertura e sugestões. Os times ficam salvos no próprio link, sem precisar de conta.',
            'Jogos diários: Sudomon, Pokrillion, Quem é esse Pokémon?, Dailymon, Tic Poke Toe e Mestre Pokémon.',
            'Randomizer de times e Extras para quem está jogando: Nuzlocke Tracker e Calculadora de Captura.',
            'Guias escritos para a AdibDex: tabela de tipos, como montar um time, Nuzlocke, captura, mecânicas de batalha, formas regionais e Pokémon Champions.',
          ],
        },
        {
          heading: 'De onde vêm os dados',
          paragraphs: [
            'As informações dos Pokémon vêm da PokéAPI, um banco de dados aberto mantido pela comunidade. As imagens vêm do repositório de sprites da PokéAPI e do Pokémon Showdown. Textos, organização, análises do Team Builder e jogos são próprios da AdibDex.',
          ],
          links: [{ label: 'PokéAPI', href: 'https://pokeapi.co/' }],
        },
        {
          heading: 'Aviso legal',
          paragraphs: [
            'Pokémon e os nomes dos personagens são marcas registradas da Nintendo, Creatures Inc. e GAME FREAK inc. A AdibDex é um site de fãs, sem fins oficiais, e não tem ligação com essas empresas nem com a The Pokémon Company.',
          ],
        },
        {
          heading: 'Contato e feedback',
          paragraphs: [
            `Encontrou um erro, tem uma ideia ou quer dar sua opinião? Escreva para ${CONTACT_EMAIL}. Toda mensagem é lida.`,
          ],
        },
      ],
    },
    en: {
      title: 'About AdibDex',
      description:
        'Meet AdibDex: a Brazilian Pokédex that looks like the device, with a Team Builder and daily Pokémon games. See where the data comes from and how to send feedback.',
      intro:
        'AdibDex is a Pokédex made in Brazil, built for quick lookups on phones and computers, with the look of a Pokédex device. It is a free, independent project by Adib.',
      sections: [
        {
          heading: "What's on the site",
          paragraphs: [],
          list: [
            'The full National Pokédex, with a page for each Pokémon: types, weaknesses, stats, abilities, moves by game and evolution line.',
            'Catalogs by generation, regional forms, Mega Evolutions, Primal and Gigantamax forms.',
            'A Team Builder with casual (any game) and competitive (Pokémon Champions) modes, with weakness and coverage analysis and suggestions. Teams are saved in the link itself, no account needed.',
            "Daily games: Sudomon, Pokrillion, Who's that Pokémon?, Dailymon, Tic Poke Toe and Pokémon Master.",
            'A team Randomizer and Extras for people playing the games: Nuzlocke Tracker and Catch Rate Calculator.',
            'Guides written for AdibDex: type chart, building a team, Nuzlocke, catching, battle mechanics, regional forms and Pokémon Champions.',
          ],
        },
        {
          heading: 'Where the data comes from',
          paragraphs: [
            "Pokémon data comes from PokéAPI, an open, community-run database. Images come from PokéAPI's sprite repository and from Pokémon Showdown. The writing, layout, Team Builder analysis and games are AdibDex's own.",
          ],
          links: [{ label: 'PokéAPI', href: 'https://pokeapi.co/' }],
        },
        {
          heading: 'Legal notice',
          paragraphs: [
            'Pokémon and character names are trademarks of Nintendo, Creatures Inc. and GAME FREAK inc. AdibDex is an unofficial fan site and is not affiliated with these companies or with The Pokémon Company.',
          ],
        },
        {
          heading: 'Contact and feedback',
          paragraphs: [
            `Found a mistake, have an idea or want to share your opinion? Write to ${CONTACT_EMAIL}. Every message is read.`,
          ],
        },
      ],
    },
  },
  privacidade: {
    pt: {
      title: 'Política de Privacidade',
      description:
        'Política de Privacidade da AdibDex: quais dados o site usa, cookies e anúncios do Google AdSense, armazenamento no navegador e seus direitos pela LGPD.',
      intro: `Esta política explica quais informações a AdibDex (adibdex.com) usa e por quê. Última atualização: ${updatedPt}.`,
      sections: [
        {
          heading: 'Dados que coletamos',
          paragraphs: [
            'A AdibDex não tem cadastro nem login e não pede nome, e-mail ou outros dados pessoais para ser usada. Se você nos escrever por e-mail, usamos seu endereço e sua mensagem só para responder.',
            'Se você usar o formulário "Enviar feedback", recebemos por e-mail a mensagem, os prints que você anexar, o e-mail (se você informar), a página em que estava, o idioma e o navegador. Usamos isso só para entender e corrigir o que foi relatado e para responder. O envio passa pela Cloudflare, que hospeda o site. Por isso, não coloque nos prints informações pessoais que não queira compartilhar.',
          ],
        },
        {
          heading: 'Armazenamento no seu navegador',
          paragraphs: [
            'Algumas preferências e progressos ficam guardados só no seu aparelho (armazenamento local do navegador), e não são enviados para nós:',
          ],
          list: [
            'tema claro ou escuro;',
            'progresso dos jogos diários e do Mestre Pokémon;',
            'último time aberto no Team Builder;',
            'estado das páginas (filtros e posição) durante a visita.',
          ],
        },
        {
          heading: 'Times do Team Builder',
          paragraphs: [
            'Os times ficam codificados no próprio link. Eles não são guardados em servidor: só quem recebe o link vê o time. Ao compartilhar, o site gera a imagem de prévia do time a partir desse código.',
          ],
        },
        {
          heading: 'Anúncios e cookies (Google AdSense)',
          paragraphs: [
            'A AdibDex exibe anúncios do Google AdSense para se manter gratuita. O Google e seus parceiros usam cookies e identificadores para mostrar anúncios com base em visitas anteriores a este e a outros sites.',
            'O uso do cookie de publicidade permite que o Google e seus parceiros exibam anúncios com base nessas visitas. Você pode desativar anúncios personalizados nas Configurações de anúncios do Google ou em aboutads.info.',
          ],
          links: [
            {
              label: 'Como o Google usa os dados de sites parceiros',
              href: 'https://policies.google.com/technologies/partner-sites',
            },
            {
              label: 'Configurações de anúncios do Google',
              href: 'https://adssettings.google.com/',
            },
            { label: 'aboutads.info', href: 'https://www.aboutads.info/' },
          ],
        },
        {
          heading: 'Estatísticas de acesso',
          paragraphs: [
            'Usamos o Cloudflare Web Analytics para contar visitas de forma agregada. Ele não usa cookies nem identifica quem você é.',
          ],
        },
        {
          heading: 'Serviços de terceiros',
          paragraphs: [
            'Para mostrar as informações, o seu navegador busca dados e imagens diretamente nestes serviços, que recebem dados técnicos como o endereço IP: PokéAPI (pokeapi.co), GitHub (imagens dos Pokémon), Pokémon Showdown (ícones) e Google Fonts (fontes). O site é hospedado na Cloudflare.',
          ],
        },
        {
          heading: 'Seus direitos (LGPD)',
          paragraphs: [
            `Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir acesso, correção ou exclusão de dados pessoais seus que tenhamos, como mensagens enviadas por e-mail. Para isso, escreva para ${CONTACT_EMAIL}. Os dados guardados no navegador você apaga limpando os dados do site nas configurações do navegador.`,
          ],
        },
        {
          heading: 'Crianças',
          paragraphs: [
            'A AdibDex é para todas as idades e não coleta de propósito dados pessoais de crianças.',
          ],
        },
        {
          heading: 'Mudanças nesta política',
          paragraphs: [
            'Quando esta política mudar, a data de atualização no topo da página também muda.',
          ],
        },
      ],
    },
    en: {
      title: 'Privacy Policy',
      description:
        "AdibDex Privacy Policy: what data the site uses, Google AdSense cookies and ads, browser storage and your rights under Brazil's data protection law.",
      intro: `This policy explains what information AdibDex (adibdex.com) uses and why. Last updated: ${updatedEn}.`,
      sections: [
        {
          heading: 'Data we collect',
          paragraphs: [
            'AdibDex has no sign-up or login and does not ask for your name, email or other personal data. If you email us, we use your address and message only to reply.',
            'If you use the "Send feedback" form, we receive by email the message, any screenshots you attach, your email (if you give it), the page you were on, the language and the browser. We use this only to understand and fix what was reported and to reply. It is sent through Cloudflare, which hosts the site. So keep personal information you do not want to share out of the screenshots.',
          ],
        },
        {
          heading: 'Storage in your browser',
          paragraphs: [
            'Some preferences and progress are kept only on your device (browser local storage) and are not sent to us:',
          ],
          list: [
            'light or dark theme;',
            'progress in the daily games and Pokémon Master;',
            'the last team opened in the Team Builder;',
            'page state (filters and scroll position) during your visit.',
          ],
        },
        {
          heading: 'Team Builder teams',
          paragraphs: [
            'Teams are encoded in the link itself. They are not stored on a server: only people who get the link can see the team. When shared, the site builds the team preview image from that code.',
          ],
        },
        {
          heading: 'Ads and cookies (Google AdSense)',
          paragraphs: [
            'AdibDex shows Google AdSense ads to stay free. Google and its partners use cookies and identifiers to serve ads based on prior visits to this and other websites.',
            "Google's use of advertising cookies enables it and its partners to serve ads based on those visits. You can opt out of personalized advertising in Google's Ads Settings or at aboutads.info.",
          ],
          links: [
            {
              label: "How Google uses data from partners' sites",
              href: 'https://policies.google.com/technologies/partner-sites',
            },
            { label: 'Google Ads Settings', href: 'https://adssettings.google.com/' },
            { label: 'aboutads.info', href: 'https://www.aboutads.info/' },
          ],
        },
        {
          heading: 'Visit statistics',
          paragraphs: [
            'We use Cloudflare Web Analytics to count visits in aggregate. It uses no cookies and does not identify you.',
          ],
        },
        {
          heading: 'Third-party services',
          paragraphs: [
            'To show information, your browser fetches data and images directly from these services, which receive technical data such as your IP address: PokéAPI (pokeapi.co), GitHub (Pokémon images), Pokémon Showdown (icons) and Google Fonts (fonts). The site is hosted on Cloudflare.',
          ],
        },
        {
          heading: 'Your rights',
          paragraphs: [
            `Under Brazil's General Data Protection Law (LGPD), you can ask to access, correct or delete personal data we hold about you, such as emails you sent. Write to ${CONTACT_EMAIL}. Data kept in your browser can be erased by clearing this site's data in your browser settings.`,
          ],
        },
        {
          heading: 'Children',
          paragraphs: [
            'AdibDex is for all ages and does not knowingly collect personal data from children.',
          ],
        },
        {
          heading: 'Changes to this policy',
          paragraphs: ['When this policy changes, the date at the top of the page changes too.'],
        },
      ],
    },
  },
  contato: {
    pt: {
      title: 'Contato',
      description:
        'Fale com a AdibDex: envie dúvidas, sugestões, correções de dados ou propostas pelo e-mail contato@adibdex.com ou pelo formulário de feedback do site.',
      intro:
        'A AdibDex é feita por uma pessoa só, e toda mensagem é lida. Escreva para tirar uma dúvida, avisar de um erro ou sugerir uma ideia.',
      sections: [
        {
          heading: 'E-mail',
          paragraphs: [
            `O endereço é ${CONTACT_EMAIL}. Respondemos em português ou em inglês, normalmente em poucos dias.`,
          ],
        },
        {
          heading: 'Formulário de feedback',
          paragraphs: [
            'O botão "Enviar feedback", no rodapé de todas as páginas, abre um formulário sem sair do site. Dá para anexar até 3 prints, o que ajuda muito quando o assunto é algo que aparece errado na tela.',
          ],
        },
        {
          heading: 'Ao relatar um erro, conte',
          paragraphs: [],
          list: [
            'em qual página estava (o link ajuda);',
            'o que esperava ver e o que apareceu;',
            'se estava no celular ou no computador, e em qual navegador.',
          ],
        },
        {
          heading: 'Sobre os dados dos Pokémon',
          paragraphs: [
            'Nomes, atributos e ataques vêm da PokéAPI, mantida pela comunidade. Se um dado estiver diferente dos jogos, avise do mesmo jeito: a gente confere e corrige no site.',
          ],
        },
      ],
    },
    en: {
      title: 'Contact',
      description:
        'Get in touch with AdibDex: send questions, suggestions, data corrections or proposals to contato@adibdex.com or through the site’s feedback form.',
      intro:
        'AdibDex is made by a single person, and every message is read. Write to ask a question, report a mistake or suggest an idea.',
      sections: [
        {
          heading: 'Email',
          paragraphs: [
            `The address is ${CONTACT_EMAIL}. We answer in Portuguese or English, usually within a few days.`,
          ],
        },
        {
          heading: 'Feedback form',
          paragraphs: [
            'The "Send feedback" button, in the footer of every page, opens a form without leaving the site. You can attach up to 3 screenshots, which helps a lot when something looks wrong on screen.',
          ],
        },
        {
          heading: 'When reporting a bug, tell us',
          paragraphs: [],
          list: [
            'which page you were on (the link helps);',
            'what you expected to see and what showed up;',
            'whether you were on a phone or a computer, and which browser.',
          ],
        },
        {
          heading: 'About Pokémon data',
          paragraphs: [
            'Names, stats and moves come from PokéAPI, run by the community. If something differs from the games, let us know anyway: we check it and fix it on the site.',
          ],
        },
      ],
    },
  },
};
