// Guides ("Guias"): articles written for the AdibDex about how Pokémon games work. Shared by the
// app (src/pages/GuidesPage.tsx) and the build script that prerenders them
// (scripts/generate-metadata-pages.mjs), so keep this file free of '@/' imports and browser APIs.

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
}

export interface ArticleText {
  title: string;
  /** Meta description: must differ from every other page. */
  description: string;
  /** One line on the guides index. */
  summary: string;
  intro: string;
  sections: ArticleSection[];
}

export interface ArticleLink {
  path: string;
  pt: string;
  en: string;
}

export interface Article {
  slug: string;
  /** Last revision of the text (YYYY-MM-DD). */
  updated: string;
  /** Pokémon shown on the guides index, as pixel sprites (PokeAPI ids). */
  sprites: number[];
  /** The AdibDex pages that put the guide into practice. */
  related: ArticleLink[];
  pt: ArticleText;
  en: ArticleText;
}

export const GUIDES_PATH = '/guias';

export const GUIDES_INDEX = {
  pt: {
    title: 'Guias de Pokémon',
    description:
      'Guias da AdibDex sobre os jogos de Pokémon: tabela de tipos, como montar um time, Nuzlocke, captura, mecânicas de batalha, formas regionais e Pokémon Champions.',
    intro:
      'Textos curtos e diretos sobre o que mais aparece na hora de jogar: como os tipos se enfrentam, como montar um time para a história, como sobreviver a um Nuzlocke e muito mais. Cada guia termina com as ferramentas da AdibDex que ajudam a colocar a ideia em prática.',
  },
  en: {
    title: 'Pokémon guides',
    description:
      'AdibDex guides to the Pokémon games: type chart, building a team, Nuzlocke, catching, battle mechanics, regional forms and Pokémon Champions.',
    intro:
      'Short, straight-to-the-point texts on what comes up most while playing: how types match up, how to build a team for the story, how to survive a Nuzlocke and more. Each guide ends with the AdibDex tools that help you put the idea into practice.',
  },
};

export const ARTICLES: Article[] = [
  {
    slug: 'tabela-de-tipos',
    updated: '2026-12-15',
    sprites: [6, 9, 3],
    related: [
      {
        path: '/teambuilder/',
        pt: 'Team Builder: fraquezas do seu time',
        en: 'Team Builder: your team’s weaknesses',
      },
      {
        path: '/national/',
        pt: 'Pokédex Nacional: filtre por tipo',
        en: 'National Pokédex: filter by type',
      },
      {
        path: '/jogos/sudomon/',
        pt: 'Sudomon: teste o que você sabe de tipos',
        en: 'Sudomon: test what you know about types',
      },
    ],
    pt: {
      title: 'Tabela de tipos Pokémon: como funcionam fraquezas, resistências e imunidades',
      description:
        'Entenda a tabela de tipos Pokémon: multiplicadores ×2, ×0,5 e ×0, tipos duplos com ×4, todas as imunidades, STAB, habilidades que mudam a conta e o que mudou em cada geração.',
      summary: 'Multiplicadores, tipos duplos, imunidades, STAB e o que mudou entre as gerações.',
      intro:
        'Quase toda decisão numa batalha Pokémon passa pelos tipos. São 18 hoje, e cada golpe tem um tipo que, contra o tipo de quem recebe, dobra, corta pela metade ou anula o dano. Saber ler essa tabela vale mais do que decorar ela inteira.',
      sections: [
        {
          heading: 'Os três multiplicadores',
          paragraphs: [
            'Um golpe pode ser super efetivo (dano ×2), pouco efetivo (×0,5) ou não ter efeito (×0). Fora desses casos, o dano é neutro (×1). Fogo é super efetivo contra Grama, pouco efetivo contra Água e neutro contra Normal, por exemplo.',
            'A tabela não é simétrica: Fogo é forte contra Gelo, mas Gelo não é fraco só por isso contra Fogo. Cada linha (tipo do golpe) e cada coluna (tipo do Pokémon) é uma relação própria.',
          ],
        },
        {
          heading: 'Tipos duplos: ×4 e ×0,25',
          paragraphs: [
            'Quando o Pokémon tem dois tipos, os multiplicadores se multiplicam. Garchomp é Dragão e Terra: Gelo é super efetivo contra os dois, então acerta ×4. Gyarados é Água e Voador: Grama é forte contra Água e fraco contra Voador, então fica neutro (×2 × 0,5 = ×1). E Elétrico, forte contra os dois, acerta Gyarados com ×4.',
            'Uma fraqueza ×4 é o ponto mais perigoso de um Pokémon, porque derruba até quem tem muita defesa. Por outro lado, um tipo duplo pode juntar resistências e virar uma muralha: Aço e Fada, como Mawile e Klefki, resistem ou são imunes a mais de dez tipos.',
          ],
        },
        {
          heading: 'Todas as imunidades',
          paragraphs: [
            'Um golpe sem efeito não causa dano nenhum, por mais forte que seja. São estas:',
          ],
          list: [
            'Normal e Lutador não afetam Fantasma.',
            'Fantasma não afeta Normal.',
            'Elétrico não afeta Terra.',
            'Terra não afeta Voador.',
            'Psíquico não afeta Sombrio.',
            'Veneno não afeta Aço.',
            'Dragão não afeta Fada.',
          ],
        },
        {
          heading: 'STAB: o bônus do próprio tipo',
          paragraphs: [
            'Quando o Pokémon usa um golpe do mesmo tipo que o seu, o dano ganha ×1,5. Esse bônus se chama STAB (Same Type Attack Bonus, bônus de ataque do mesmo tipo). Por isso um Thunderbolt de Pikachu bate mais forte que o mesmo golpe vindo de um Pokémon Normal.',
            'A habilidade Adaptability aumenta o STAB para ×2. Na 9ª geração, terastalizar no mesmo tipo que o Pokémon já tinha também leva o STAB a ×2.',
          ],
        },
        {
          heading: 'Habilidades e itens que mudam a conta',
          paragraphs: [
            'A tabela é o ponto de partida, mas algumas habilidades criam imunidades novas. Levitate deixa o Pokémon imune a Terra; Flash Fire, a Fogo; Water Absorb e Storm Drain, a Água; Volt Absorb e Lightning Rod, a Elétrico; Sap Sipper, a Grama. Shedinja, com Wonder Guard, só leva dano de golpes super efetivos.',
            'Na hora de montar um time, vale olhar as habilidades junto com os tipos: um Pokémon fraco a Terra com Levitate não tem essa fraqueza na prática. O Team Builder da AdibDex já considera essas imunidades quando analisa o time.',
          ],
        },
        {
          heading: 'O que mudou entre as gerações',
          paragraphs: ['A tabela de hoje é resultado de três grandes mudanças:'],
          list: [
            '1ª geração: 15 tipos. Por um erro de programação, golpes Fantasma não afetavam Psíquico; Inseto e Veneno eram super efetivos um contra o outro; e Gelo era neutro contra Fogo.',
            '2ª geração: chegam Sombrio e Aço, criados em parte para frear os Psíquicos. Fantasma passa a ser super efetivo contra Psíquico.',
            '6ª geração: chega Fada, imune a Dragão e forte contra Lutador e Sombrio. Aço deixa de resistir a Fantasma e Sombrio.',
          ],
        },
        {
          heading: 'Como usar isso na prática',
          paragraphs: [
            'Para atacar, procure golpes de tipos que se completam. Gelo e Elétrico, juntos, acertam quase todos os tipos ao menos de forma neutra. Fantasma e Lutador também se cobrem bem: nenhum tipo é imune aos dois.',
            'Para defender, conte quantos membros do time são fracos ao mesmo tipo. Três Pokémon fracos a Terra significam que um único Earthquake ameaça metade do time. Trocar um deles por alguém que resista ou seja imune costuma resolver mais do que subir de nível.',
          ],
        },
      ],
    },
    en: {
      title: 'Pokémon type chart: how weaknesses, resistances and immunities work',
      description:
        'Understand the Pokémon type chart: ×2, ×0.5 and ×0 multipliers, dual types with ×4, every immunity, STAB, abilities that change the math and what changed in each generation.',
      summary: 'Multipliers, dual types, immunities, STAB and what changed between generations.',
      intro:
        'Almost every decision in a Pokémon battle goes through types. There are 18 today, and every move has a type that, against the type of the target, doubles, halves or cancels the damage. Knowing how to read the chart is worth more than memorizing all of it.',
      sections: [
        {
          heading: 'The three multipliers',
          paragraphs: [
            'A move can be super effective (×2 damage), not very effective (×0.5) or have no effect (×0). Otherwise, damage is neutral (×1). Fire is super effective against Grass, not very effective against Water and neutral against Normal, for example.',
            'The chart is not symmetrical: Fire is strong against Ice, but that does not make Ice weak to Fire on its own. Each row (the move’s type) and each column (the Pokémon’s type) is a relationship of its own.',
          ],
        },
        {
          heading: 'Dual types: ×4 and ×0.25',
          paragraphs: [
            'When a Pokémon has two types, the multipliers are multiplied. Garchomp is Dragon and Ground: Ice is super effective against both, so it hits ×4. Gyarados is Water and Flying: Grass is strong against Water and weak against Flying, so it ends up neutral (×2 × 0.5 = ×1). And Electric, strong against both, hits Gyarados ×4.',
            'A ×4 weakness is a Pokémon’s most dangerous spot, because it takes down even sturdy defenders. On the other hand, a dual type can stack resistances into a wall: Steel and Fairy, like Mawile and Klefki, resist or are immune to more than ten types.',
          ],
        },
        {
          heading: 'Every immunity',
          paragraphs: [
            'A move with no effect deals no damage at all, however strong it is. These are:',
          ],
          list: [
            'Normal and Fighting do not affect Ghost.',
            'Ghost does not affect Normal.',
            'Electric does not affect Ground.',
            'Ground does not affect Flying.',
            'Psychic does not affect Dark.',
            'Poison does not affect Steel.',
            'Dragon does not affect Fairy.',
          ],
        },
        {
          heading: 'STAB: the same-type bonus',
          paragraphs: [
            'When a Pokémon uses a move of its own type, the damage gets ×1.5. This bonus is called STAB (Same Type Attack Bonus). That is why Pikachu’s Thunderbolt hits harder than the same move from a Normal Pokémon.',
            'The ability Adaptability raises STAB to ×2. In generation 9, Terastallizing into a type the Pokémon already had also brings STAB to ×2.',
          ],
        },
        {
          heading: 'Abilities and items that change the math',
          paragraphs: [
            'The chart is the starting point, but some abilities create new immunities. Levitate makes a Pokémon immune to Ground; Flash Fire, to Fire; Water Absorb and Storm Drain, to Water; Volt Absorb and Lightning Rod, to Electric; Sap Sipper, to Grass. Shedinja, with Wonder Guard, only takes damage from super effective moves.',
            'When building a team, look at abilities together with types: a Pokémon weak to Ground with Levitate does not have that weakness in practice. The AdibDex Team Builder already counts these immunities when it analyzes a team.',
          ],
        },
        {
          heading: 'What changed between generations',
          paragraphs: ['Today’s chart is the result of three big changes:'],
          list: [
            'Generation 1: 15 types. Because of a programming error, Ghost moves did not affect Psychic; Bug and Poison were super effective against each other; and Ice was neutral against Fire.',
            'Generation 2: Dark and Steel arrive, partly to rein in Psychic types. Ghost becomes super effective against Psychic.',
            'Generation 6: Fairy arrives, immune to Dragon and strong against Fighting and Dark. Steel stops resisting Ghost and Dark.',
          ],
        },
        {
          heading: 'Putting it into practice',
          paragraphs: [
            'On offense, look for move types that complement each other. Ice and Electric together hit almost every type at least neutrally. Ghost and Fighting also cover each other well: no type is immune to both.',
            'On defense, count how many team members are weak to the same type. Three Pokémon weak to Ground means a single Earthquake threatens half the team. Swapping one of them for something that resists it or is immune usually helps more than gaining levels.',
          ],
        },
      ],
    },
  },
  {
    slug: 'como-montar-um-time',
    updated: '2026-12-15',
    sprites: [448, 445, 149],
    related: [
      {
        path: '/teambuilder/',
        pt: 'Team Builder: monte e avalie seu time',
        en: 'Team Builder: build and rate your team',
      },
      {
        path: '/jogos/randomizer/',
        pt: 'Randomizer: sorteie um time para variar',
        en: 'Randomizer: draw a team for a change',
      },
      { path: '/guias/tabela-de-tipos/', pt: 'Guia: tabela de tipos', en: 'Guide: type chart' },
    ],
    pt: {
      title: 'Como montar um time Pokémon para zerar a história',
      description:
        'Passo a passo para montar um time Pokémon equilibrado para a campanha: variedade de tipos, golpes de cobertura, funções no time, ginásios, evoluções por troca e erros comuns.',
      summary: 'Tipos variados, golpes de cobertura, funções e os erros mais comuns na campanha.',
      intro:
        'Na história dos jogos quase qualquer time chega ao fim, mas um time bem pensado chega com menos sufoco, menos itens gastos e mais diversão. Estas são as ideias que mais fazem diferença, sem precisar de nada do competitivo.',
      sections: [
        {
          heading: 'Comece pelo inicial e capture cedo',
          paragraphs: [
            'O inicial é o membro mais garantido do time: vem cedo, evolui bem e quase sempre tem bons golpes do próprio tipo. Monte o resto em volta dele. Nas primeiras rotas, capture dois ou três Pokémon logo de cara, mesmo que não fiquem até o fim: eles ganham experiência enquanto você descobre quem vale a pena.',
            'Pokémon que aparecem cedo e evoluem rápido, como os pássaros comuns e os insetos de três estágios, seguram bem o começo do jogo. Mais tarde, troque-os por quem aparecer melhor.',
          ],
        },
        {
          heading: 'Varie os tipos',
          paragraphs: [
            'Seis Pokémon de seis tipos diferentes já resolvem metade do problema. O que mais derruba um time é ter vários membros fracos ao mesmo tipo: se três deles apanham de Gelo, um único treinador com um Pokémon de Gelo vira um muro.',
            'Uma combinação clássica é o trio Fogo, Água e Grama, que se protegem entre si. Somando um Elétrico, um Terra ou Lutador e um Voador ou Psíquico, o time já cobre quase todos os ginásios.',
          ],
        },
        {
          heading: 'Golpes: dois do tipo, dois de cobertura',
          paragraphs: [
            'Uma boa regra para os quatro golpes de cada Pokémon: um ou dois ataques do próprio tipo, que ganham o bônus de STAB, e um ou dois de outros tipos para acertar quem resiste ao principal. Um Pokémon de Água com um golpe de Gelo, por exemplo, deixa de travar contra Grama e Dragão.',
            'Golpes de status também ajudam muito na história: Thunder Wave deixa o adversário lento, Will-O-Wisp corta o dano dos atacantes físicos e golpes que aumentam atributos, como Swords Dance, permitem varrer um treinador inteiro com um Pokémon só.',
            'Até a 6ª geração, as MOs (Máquinas Ocultas) como Cut, Surf e Strength são necessárias para andar pelo mapa e ocupam espaço de golpe. Muita gente reserva um Pokémon só para carregá-las, em vez de estragar o conjunto de golpes dos principais.',
          ],
        },
        {
          heading: 'Pense em funções',
          paragraphs: ['Além dos tipos, um time equilibrado mistura estilos:'],
          list: [
            'Um atacante rápido, que bate primeiro e termina batalhas antes do adversário agir.',
            'Um Pokémon resistente, que aguenta golpes enquanto você cura os outros.',
            'Atacantes físicos e especiais: se todos usam Ataque, um adversário de Defesa alta segura o time inteiro.',
            'Alguém com golpes de status ou de cura, para batalhas longas como a da Liga.',
          ],
        },
        {
          heading: 'Olhe o próximo ginásio',
          paragraphs: [
            'Cada líder de ginásio usa um tipo só, e a ordem dos ginásios aparece cedo em cada jogo. Antes de cada um, confira se o time tem alguém que resista ao tipo do líder e um golpe super efetivo contra ele. Às vezes vale capturar um Pokémon só para aquela batalha.',
            'Na Liga, a Elite Four e o campeão misturam tipos, então a variedade do time é o que conta. Chegue com o time alguns níveis acima do último ginásio e com itens de cura.',
          ],
        },
        {
          heading: 'Evoluções por troca e por item',
          paragraphs: [
            'Alguns Pokémon só evoluem por troca, como Kadabra, Machoke, Graveler e Haunter. Se você não tem com quem trocar, esses Pokémon param no meio do caminho e ficam bem mais fracos que a forma final. Vale checar antes de investir neles.',
            'Outros evoluem com pedras (Pikachu com Thunder Stone, Eevee com várias) ou por amizade. Na ficha de cada Pokémon da AdibDex, a linha evolutiva mostra como cada evolução acontece.',
          ],
        },
        {
          heading: 'Erros comuns',
          list: [
            'Deixar o inicial muito acima do resto: quando ele cai, ninguém mais segura a batalha.',
            'Ensinar golpes fortes de pouca precisão em tudo: Hydro Pump e Fire Blast erram na hora errada.',
            'Ignorar a natureza: uma natureza que reduz o atributo de ataque do Pokémon faz diferença ao longo do jogo.',
            'Guardar todos os itens de cura para o final e perder batalhas que dava para vencer.',
          ],
          paragraphs: [],
        },
      ],
    },
    en: {
      title: 'How to build a Pokémon team to beat the story',
      description:
        'Step by step to build a balanced Pokémon team for the campaign: type variety, coverage moves, team roles, gyms, trade evolutions and common mistakes.',
      summary: 'Varied types, coverage moves, roles and the most common campaign mistakes.',
      intro:
        'In the games’ story almost any team reaches the end, but a well-thought-out team gets there with less struggle, fewer items spent and more fun. These are the ideas that make the biggest difference, with nothing from competitive play needed.',
      sections: [
        {
          heading: 'Start with the starter and catch early',
          paragraphs: [
            'The starter is the team’s most reliable member: it comes early, evolves well and almost always has good moves of its own type. Build the rest around it. On the first routes, catch two or three Pokémon right away, even if they won’t stay until the end: they gain experience while you find out who is worth keeping.',
            'Pokémon that show up early and evolve fast, like common birds and three-stage bugs, carry the start of the game well. Later on, swap them for better ones as they appear.',
          ],
        },
        {
          heading: 'Vary the types',
          paragraphs: [
            'Six Pokémon of six different types already solve half the problem. What takes a team down most is having several members weak to the same type: if three of them are hit hard by Ice, a single trainer with an Ice Pokémon becomes a wall.',
            'A classic combination is the Fire, Water and Grass trio, which protect each other. Add an Electric, a Ground or Fighting and a Flying or Psychic type, and the team already covers almost every gym.',
          ],
        },
        {
          heading: 'Moves: two of its type, two for coverage',
          paragraphs: [
            'A good rule for each Pokémon’s four moves: one or two attacks of its own type, which get the STAB bonus, and one or two of other types to hit what resists the main one. A Water Pokémon with an Ice move, for example, stops getting stuck against Grass and Dragon.',
            'Status moves also help a lot in the story: Thunder Wave slows the opponent down, Will-O-Wisp cuts the damage of physical attackers and stat-boosting moves such as Swords Dance let a single Pokémon sweep a whole trainer.',
            'Up to generation 6, HMs (Hidden Machines) such as Cut, Surf and Strength are needed to get around the map and take up move slots. Many players keep one Pokémon just to carry them, instead of spoiling the main members’ movesets.',
          ],
        },
        {
          heading: 'Think in roles',
          paragraphs: ['Besides types, a balanced team mixes styles:'],
          list: [
            'A fast attacker that strikes first and ends battles before the opponent acts.',
            'A sturdy Pokémon that takes hits while you heal the others.',
            'Physical and special attackers: if everyone uses Attack, an opponent with high Defense stops the whole team.',
            'Someone with status or healing moves, for long fights like the League.',
          ],
        },
        {
          heading: 'Look at the next gym',
          paragraphs: [
            'Each gym leader uses a single type, and the gym order shows up early in every game. Before each one, check that the team has someone who resists the leader’s type and a super effective move against it. Sometimes it is worth catching a Pokémon just for that battle.',
            'In the League, the Elite Four and the champion mix types, so the team’s variety is what counts. Arrive a few levels above the last gym and with healing items.',
          ],
        },
        {
          heading: 'Trade and item evolutions',
          paragraphs: [
            'Some Pokémon only evolve by trading, such as Kadabra, Machoke, Graveler and Haunter. If you have no one to trade with, these Pokémon stop halfway and stay much weaker than the final form. Check before investing in them.',
            'Others evolve with stones (Pikachu with a Thunder Stone, Eevee with several) or by friendship. On each Pokémon’s AdibDex page, the evolution line shows how every evolution happens.',
          ],
        },
        {
          heading: 'Common mistakes',
          list: [
            'Leaving the starter far above the rest: when it falls, no one else can hold the battle.',
            'Teaching low-accuracy power moves to everyone: Hydro Pump and Fire Blast miss at the worst time.',
            'Ignoring nature: a nature that lowers the Pokémon’s attacking stat adds up over the game.',
            'Saving every healing item for the end and losing battles you could have won.',
          ],
          paragraphs: [],
        },
      ],
    },
  },
  {
    slug: 'nuzlocke',
    updated: '2026-12-15',
    sprites: [274, 286, 143],
    related: [
      {
        path: '/extras/nuzlocke/',
        pt: 'Nuzlocke Tracker: registre sua run',
        en: 'Nuzlocke Tracker: log your run',
      },
      {
        path: '/extras/captura/',
        pt: 'Calculadora de Captura: não perca o encontro',
        en: 'Catch Rate Calculator: don’t waste the encounter',
      },
      {
        path: '/teambuilder/',
        pt: 'Team Builder: analise os sobreviventes',
        en: 'Team Builder: analyze your survivors',
      },
    ],
    pt: {
      title: 'Nuzlocke: regras, variações e dicas para a primeira run',
      description:
        'O que é o desafio Nuzlocke, de onde veio o nome, as regras básicas e as variações mais usadas (duplicatas, nível máximo, Hardcore, Soul Link) e dicas para sobreviver à primeira run.',
      summary:
        'De onde veio, regras básicas, variações populares e como sobreviver à primeira run.',
      intro:
        'O Nuzlocke é o desafio feito pelos fãs mais conhecido de Pokémon. Ele transforma um jogo que você talvez já tenha zerado em algo tenso, em que cada encontro importa e cada Pokémon perdido dói.',
      sections: [
        {
          heading: 'De onde veio o nome',
          paragraphs: [
            'O desafio nasceu em 2010, numa história em quadrinhos feita por um fã jogando Pokémon Ruby com regras próprias. Um Nuzleaf aparecia com frequência nas tiras, e a mistura do nome dele com o de John Locke, personagem da série Lost, virou "Nuzlocke". As regras se espalharam pelos fóruns e hoje são jogadas em todos os jogos da série.',
          ],
        },
        {
          heading: 'As duas regras básicas',
          list: [
            'Só pode capturar o primeiro Pokémon que encontrar em cada rota, caverna ou cidade. Se ele fugir ou desmaiar, o encontro daquele lugar está perdido.',
            'Pokémon que desmaia conta como morto: vai para uma Box "cemitério" ou é solto, e não pode mais ser usado.',
          ],
          paragraphs: [
            'Quase todo mundo soma uma terceira regra: dar apelido a todos os Pokémon, para criar laço com o time. Se o time inteiro desmaiar, a run acaba.',
          ],
        },
        {
          heading: 'Variações mais comuns',
          paragraphs: [
            'As regras básicas deixam espaço para combinar, e a comunidade tem algumas cláusulas populares:',
          ],
          list: [
            'Cláusula de duplicatas: se o primeiro encontro for uma espécie (ou linha evolutiva) que você já tem, vale o próximo.',
            'Cláusula de shiny: um Pokémon shiny sempre pode ser capturado, mesmo fora do primeiro encontro.',
            'Modo Set: o jogo não oferece trocar de Pokémon quando você derrota o do adversário.',
            'Nível máximo: nenhum Pokémon pode passar do nível do mais forte do próximo líder de ginásio.',
            'Hardcore: junta Set, nível máximo e proíbe itens de cura durante as batalhas.',
            'Soul Link: duas pessoas jogam juntas e os Pokémon da mesma rota ficam ligados; se um morre, o outro também.',
          ],
        },
        {
          heading: 'Qual jogo escolher',
          paragraphs: [
            'Para a primeira run, jogos com muitas rotas e bastante variedade de Pokémon logo no começo facilitam a vida: FireRed/LeafGreen, Emerald, Platinum, HeartGold/SoulSilver e Black 2/White 2 são escolhas comuns. Jogos com poucas opções no início, ou com batalhas famosas por serem difíceis cedo, ficam melhores para uma segunda tentativa.',
          ],
        },
        {
          heading: 'Dicas para sobreviver',
          list: [
            'Treine mais Pokémon do que precisa. Um banco de reservas no mesmo nível salva a run quando alguém morre perto de um ginásio.',
            'Estude o próximo líder antes de entrar: os times dos líderes são fixos, então dá para saber de antemão quais Pokémon e golpes vêm.',
            'Leve sempre alguém que resista ao tipo do líder, para trocar sem tomar dano super efetivo.',
            'Cuidado com golpes de dano fixo e com acertos críticos: um Pokémon com pouco HP não está seguro só porque o golpe é fraco.',
            'Não use golpes que derrubam o Pokémon selvagem sem querer. False Swipe deixa ele com 1 HP e garante o encontro.',
            'Algumas batalhas ficaram famosas por acabar com runs, como a Miltank de Whitney, com Rollout, em Gold/Silver. Pesquise as batalhas difíceis do seu jogo.',
          ],
          paragraphs: [],
        },
        {
          heading: 'Registrando a run',
          paragraphs: [
            'Num Nuzlocke é fácil esquecer em qual rota você já gastou o encontro. O Nuzlocke Tracker da AdibDex lista os lugares de cada jogo com os Pokémon que aparecem neles, guarda quem está vivo, na Box ou derrotado e salva tudo no próprio link, sem login.',
          ],
        },
      ],
    },
    en: {
      title: 'Nuzlocke: rules, variants and tips for your first run',
      description:
        'What the Nuzlocke challenge is, where the name came from, the basic rules and the most used variants (dupes, level caps, Hardcore, Soul Link) and tips to survive your first run.',
      summary:
        'Where it came from, basic rules, popular variants and how to survive your first run.',
      intro:
        'The Nuzlocke is the best-known fan-made Pokémon challenge. It turns a game you may have already beaten into something tense, where every encounter matters and every lost Pokémon hurts.',
      sections: [
        {
          heading: 'Where the name came from',
          paragraphs: [
            'The challenge was born in 2010, in a comic made by a fan playing Pokémon Ruby with their own rules. A Nuzleaf showed up often in the strips, and mixing its name with John Locke’s, a character from the series Lost, became "Nuzlocke". The rules spread through forums and are now played in every game of the series.',
          ],
        },
        {
          heading: 'The two basic rules',
          list: [
            'You may only catch the first Pokémon you encounter on each route, cave or town. If it flees or faints, that place’s encounter is lost.',
            'A Pokémon that faints counts as dead: it goes to a "graveyard" Box or is released, and can no longer be used.',
          ],
          paragraphs: [
            'Almost everyone adds a third rule: nickname every Pokémon, to bond with the team. If the whole team faints, the run is over.',
          ],
        },
        {
          heading: 'Most common variants',
          paragraphs: [
            'The basic rules leave room to mix things up, and the community has a few popular clauses:',
          ],
          list: [
            'Dupes clause: if the first encounter is a species (or evolution line) you already have, the next one counts.',
            'Shiny clause: a shiny Pokémon can always be caught, even outside the first encounter.',
            'Set mode: the game does not offer a switch when you knock out the opponent’s Pokémon.',
            'Level caps: no Pokémon may go above the level of the next gym leader’s strongest.',
            'Hardcore: combines Set, level caps and bans healing items during battles.',
            'Soul Link: two people play together and the Pokémon from the same route are linked; if one dies, so does the other.',
          ],
        },
        {
          heading: 'Which game to pick',
          paragraphs: [
            'For a first run, games with many routes and plenty of Pokémon variety early on make life easier: FireRed/LeafGreen, Emerald, Platinum, HeartGold/SoulSilver and Black 2/White 2 are common choices. Games with few early options, or with battles famous for being hard early, are better for a second attempt.',
          ],
        },
        {
          heading: 'Tips to survive',
          list: [
            'Train more Pokémon than you need. A bench at the same level saves the run when someone dies near a gym.',
            'Study the next leader before going in: leaders’ teams are fixed, so you can know in advance which Pokémon and moves are coming.',
            'Always bring someone who resists the leader’s type, to switch in without taking super effective damage.',
            'Watch out for fixed-damage moves and critical hits: a Pokémon with low HP is not safe just because the move is weak.',
            'Don’t use moves that knock out the wild Pokémon by accident. False Swipe leaves it at 1 HP and secures the encounter.',
            'Some battles became famous for ending runs, like Whitney’s Miltank with Rollout in Gold/Silver. Look up the hard battles of your game.',
          ],
          paragraphs: [],
        },
        {
          heading: 'Logging the run',
          paragraphs: [
            'In a Nuzlocke it is easy to forget where you already used the encounter. The AdibDex Nuzlocke Tracker lists each game’s places with the Pokémon found there, keeps who is alive, in the Box or defeated, and saves everything in the link itself, with no login.',
          ],
        },
      ],
    },
  },
  {
    slug: 'como-capturar-pokemon',
    updated: '2026-12-15',
    sprites: [150, 63, 382],
    related: [
      {
        path: '/extras/captura/',
        pt: 'Calculadora de Captura: a chance de cada bola',
        en: 'Catch Rate Calculator: each ball’s chance',
      },
      { path: '/extras/nuzlocke/', pt: 'Nuzlocke Tracker', en: 'Nuzlocke Tracker' },
      { path: '/national/', pt: 'Pokédex Nacional', en: 'National Pokédex' },
    ],
    pt: {
      title: 'Como capturar Pokémon lendários e difíceis sem gastar todas as Poké Balls',
      description:
        'Estratégia para capturar Pokémon difíceis e lendários: HP baixo com False Swipe, sono em vez de paralisia, qual Poké Ball usar em cada situação e como lidar com quem foge ou se derruba.',
      summary: 'HP baixo, o melhor status, qual Poké Ball usar e como lidar com quem foge.',
      intro:
        'Lendários como Mewtwo e Rayquaza têm a menor taxa de captura dos jogos, e um arremesso com o HP cheio quase nunca funciona. Com a preparação certa, dá para capturar a maioria deles em poucas tentativas.',
      sections: [
        {
          heading: 'O que pesa na captura',
          paragraphs: [
            'Toda espécie tem uma taxa de captura, de 3 (a maioria dos lendários) a 255 (Pokémon comuns do começo do jogo). Sobre ela o jogo aplica o HP restante, o status e o bônus da Poké Ball. Nos jogos mais novos entram também o nível e a quantidade de espécies já capturadas. Você não muda a taxa da espécie, mas controla todo o resto.',
          ],
        },
        {
          heading: 'Passo 1: HP no mínimo, sem derrotar',
          paragraphs: [
            'Quanto menos HP, maior a chance: com 1 HP a captura fica quase três vezes mais fácil do que com o HP cheio. O golpe ideal é False Swipe, que nunca deixa o alvo com menos de 1 HP. Scyther, Gallade, Farfetch’d e vários Pokémon de tipo Normal ou Inseto aprendem esse golpe. Hold Back faz a mesma coisa.',
            'Sem False Swipe, use golpes fracos e olhe a barra de HP a cada turno. Evite golpes de vários acertos e golpes com efeito de queimadura ou veneno, que continuam tirando HP depois.',
          ],
        },
        {
          heading: 'Passo 2: sono é melhor que paralisia',
          paragraphs: [
            'Dormindo ou congelado, o Pokémon fica muito mais fácil de capturar (×2, ou ×2,5 da 5ª geração em diante). Paralisia, queimadura e veneno ajudam menos (×1,5) e os dois últimos ainda tiram HP a cada turno, o que pode derrubar o alvo.',
            'Golpes como Spore, Sleep Powder, Hypnosis e Yawn resolvem. Quando o sono acabar, coloque o Pokémon para dormir de novo antes de continuar arremessando. Se só tiver paralisia, Thunder Wave serve, mas não funciona em Pokémon de Terra nem, da 6ª geração em diante, de Elétrico.',
          ],
        },
        {
          heading: 'Passo 3: a Poké Ball certa',
          paragraphs: ['Mais cara nem sempre é melhor. Cada bola tem a sua situação:'],
          list: [
            'Quick Ball: ótima no primeiro turno, antes de qualquer preparação. Vale tentar uma logo de cara.',
            'Timer Ball: fica melhor a cada turno, até quatro vezes a chance de uma Poké Ball comum. É a escolha para batalhas longas contra lendários.',
            'Dusk Ball: bônus alto à noite e em cavernas, onde muitos lendários ficam.',
            'Ultra Ball: o dobro da Poké Ball comum, em qualquer situação.',
            'Net Ball, Dive Ball, Repeat Ball e outras: bônus grande em casos específicos, como Pokémon de Água e Inseto ou espécies que você já capturou.',
          ],
        },
        {
          heading: 'Quem foge ou se derruba',
          paragraphs: [
            'Alguns Pokémon dificultam a captura de propósito. Abra usa Teleport para fugir logo no primeiro turno; nesse caso, comece com uma Quick Ball ou faça ele dormir antes de qualquer coisa. Geodude e Voltorb podem usar Self-Destruct e Explosion, que derrubam o próprio usuário. Pokémon com Roar ou Whirlwind encerram a batalha sozinhos.',
            'Em jogos antigos, alguns lendários errantes (como os cães de Johto) fogem no primeiro turno. Um Pokémon com Mean Look ou a habilidade Shadow Tag impede a fuga.',
          ],
        },
        {
          heading: 'Antes de começar',
          paragraphs: [
            'Salve o jogo antes de enfrentar um lendário: se ele for derrotado sem querer, dá para tentar de novo. Leve um Pokémon que aguente vários turnos e cure ele enquanto arremessa. E se tiver uma Master Ball, use-a no Pokémon mais difícil do jogo ou num errante, que é o que mais dá trabalho.',
            'A Calculadora de Captura da AdibDex mostra a chance exata de cada bola no jogo escolhido, com o HP e o status do momento, para você saber quando vale arremessar.',
          ],
        },
      ],
    },
    en: {
      title: 'How to catch legendary and hard Pokémon without wasting every Poké Ball',
      description:
        'Strategy for catching hard and legendary Pokémon: low HP with False Swipe, sleep over paralysis, which Poké Ball to use in each situation and how to deal with Pokémon that flee or knock themselves out.',
      summary:
        'Low HP, the best status, which Poké Ball to use and how to deal with fleeing Pokémon.',
      intro:
        'Legendaries such as Mewtwo and Rayquaza have the lowest catch rates in the games, and a throw at full HP almost never works. With the right preparation, you can catch most of them in a few tries.',
      sections: [
        {
          heading: 'What counts in a capture',
          paragraphs: [
            'Every species has a catch rate, from 3 (most legendaries) to 255 (common early-game Pokémon). On top of it the game applies remaining HP, status and the Poké Ball’s bonus. Newer games also count level and how many species you have caught. You cannot change the species’ rate, but you control everything else.',
          ],
        },
        {
          heading: 'Step 1: lowest HP, without knocking it out',
          paragraphs: [
            'The less HP, the better the chance: at 1 HP a capture is almost three times easier than at full HP. The ideal move is False Swipe, which never leaves the target below 1 HP. Scyther, Gallade, Farfetch’d and several Normal and Bug Pokémon learn it. Hold Back does the same.',
            'Without False Swipe, use weak moves and watch the HP bar every turn. Avoid multi-hit moves and moves that burn or poison, which keep taking HP afterwards.',
          ],
        },
        {
          heading: 'Step 2: sleep beats paralysis',
          paragraphs: [
            'Asleep or frozen, a Pokémon is much easier to catch (×2, or ×2.5 from generation 5 on). Paralysis, burn and poison help less (×1.5), and the last two also take HP every turn, which can knock the target out.',
            'Moves such as Spore, Sleep Powder, Hypnosis and Yawn do the job. When it wakes up, put it back to sleep before throwing more balls. If you only have paralysis, Thunder Wave works, but not on Ground types nor, from generation 6 on, on Electric types.',
          ],
        },
        {
          heading: 'Step 3: the right Poké Ball',
          paragraphs: ['More expensive is not always better. Each ball has its moment:'],
          list: [
            'Quick Ball: great on the first turn, before any setup. Worth trying one right away.',
            'Timer Ball: gets better every turn, up to four times a regular Poké Ball’s chance. The choice for long battles against legendaries.',
            'Dusk Ball: a high bonus at night and in caves, where many legendaries live.',
            'Ultra Ball: twice a regular Poké Ball, in any situation.',
            'Net Ball, Dive Ball, Repeat Ball and others: a big bonus in specific cases, such as Water and Bug Pokémon or species you have already caught.',
          ],
        },
        {
          heading: 'Pokémon that flee or knock themselves out',
          paragraphs: [
            'Some Pokémon make capture hard on purpose. Abra uses Teleport to escape on the first turn; in that case, start with a Quick Ball or put it to sleep before anything else. Geodude and Voltorb may use Self-Destruct and Explosion, which knock out the user. Pokémon with Roar or Whirlwind end the battle on their own.',
            'In older games, some roaming legendaries (like Johto’s legendary dogs) flee on the first turn. A Pokémon with Mean Look or the ability Shadow Tag stops them from escaping.',
          ],
        },
        {
          heading: 'Before you start',
          paragraphs: [
            'Save before facing a legendary: if it gets knocked out by accident, you can try again. Bring a Pokémon that lasts several turns and heal it while you throw. And if you have a Master Ball, use it on the game’s hardest Pokémon or on a roamer, which is the most work.',
            'The AdibDex Catch Rate Calculator shows the exact chance of each ball in the chosen game, with the current HP and status, so you know when a throw is worth it.',
          ],
        },
      ],
    },
  },
  {
    slug: 'mecanicas-de-batalha',
    updated: '2026-12-15',
    sprites: [94, 25, 1024],
    related: [
      {
        path: '/mega/',
        pt: 'Mega Evoluções e formas Primal',
        en: 'Mega Evolution and Primal forms',
      },
      { path: '/gmax/', pt: 'Formas Gigantamax', en: 'Gigantamax forms' },
      {
        path: '/teambuilder/',
        pt: 'Team Builder: mecânicas de cada jogo',
        en: 'Team Builder: each game’s mechanics',
      },
    ],
    pt: {
      title: 'Mega Evolução, Golpes Z, Dynamax e Terastal: as mecânicas especiais de cada geração',
      description:
        'Como funcionam as mecânicas especiais de batalha Pokémon: Mega Evolução e Primal (6ª geração), Golpes Z (7ª), Dynamax e Gigantamax (8ª) e Terastal (9ª), com as regras de cada uma.',
      summary:
        'Mega Evolução, Primal, Golpes Z, Dynamax, Gigantamax e Terastal, geração por geração.',
      intro:
        'Desde a 6ª geração, cada nova leva de jogos trouxe um recurso que muda as batalhas e que só pode ser usado uma vez por luta. Elas não se misturam: cada jogo tem a sua. Veja como cada uma funciona e onde aparece.',
      sections: [
        {
          heading: 'Mega Evolução (6ª geração)',
          paragraphs: [
            'Estreou em Pokémon X e Y. Durante a batalha, um Pokémon segurando a Mega Pedra certa se transforma na forma Mega, com atributos maiores (100 pontos a mais no total), e às vezes outro tipo e outra habilidade. Mega Charizard X, por exemplo, vira Fogo e Dragão.',
            'Só um Pokémon por batalha pode Mega Evoluir, e a forma dura até o fim da luta. Como a Mega Pedra ocupa o item, o Pokémon abre mão de itens como Leftovers. A mecânica voltou em Pokémon Legends: Z-A e no Pokémon Champions, com Megas novas.',
          ],
        },
        {
          heading: 'Reversão Primal',
          paragraphs: [
            'Em Omega Ruby e Alpha Sapphire, Groudon e Kyogre ganharam formas Primal com a Red Orb e a Blue Orb. A transformação é automática quando entram em batalha e não conta como a Mega Evolução do time. As habilidades das formas Primal criam um clima extremo que anula golpes de Água ou de Fogo.',
          ],
        },
        {
          heading: 'Golpes Z (7ª geração)',
          paragraphs: [
            'Em Sun, Moon, Ultra Sun e Ultra Moon, um Pokémon segurando um Cristal Z pode transformar um golpe do tipo do cristal num Golpe Z, um ataque muito mais forte, uma vez por batalha. Golpes de status viram versões com um bônus extra, como recuperar todo o HP ou aumentar atributos.',
            'Alguns Pokémon têm Cristais Z exclusivos, com golpes próprios, como o Catastropika de Pikachu ou o Sinister Arrow Raid de Decidueye.',
          ],
        },
        {
          heading: 'Dynamax e Gigantamax (8ª geração)',
          paragraphs: [
            'Em Sword e Shield, qualquer Pokémon pode crescer por três turnos, uma vez por batalha, em estádios e Max Raids. Dinamaxado, ele tem o dobro do HP e os golpes viram Max Moves, que mudam o clima, o terreno ou os atributos de acordo com o tipo.',
            'Algumas espécies têm uma forma Gigantamax, com visual próprio e um G-Max Move exclusivo no lugar de um Max Move, como o G-Max Wildfire de Charizard, que continua causando dano por alguns turnos.',
          ],
        },
        {
          heading: 'Terastal (9ª geração)',
          paragraphs: [
            'Em Scarlet e Violet, todo Pokémon tem um Tera Type. Ao terastalizar, uma vez por batalha, ele passa a ter só esse tipo na defesa até o fim da luta, mas mantém o STAB dos tipos originais. Se o Tera Type for um dos tipos que ele já tinha, o STAB desse tipo sobe para ×2.',
            'A grande sacada é a surpresa: um Dragonite que vira Normal perde a fraqueza ×4 a Gelo, e um Pokémon de Água que vira Grama passa a resistir a Elétrico. O golpe Tera Blast assume o Tera Type do usuário. A DLC trouxe ainda o tipo Stellar, que dá um bônus de dano uma vez por tipo de golpe.',
          ],
        },
        {
          heading: 'Por que uma por batalha',
          paragraphs: [
            'Todas essas mecânicas têm a mesma regra: um uso por batalha, com um único Pokémon. Isso cria uma decisão estratégica: gastar logo para ganhar vantagem ou guardar para virar o jogo. No Team Builder da AdibDex, cada jogo mostra só a mecânica dele, como Mega Pedras em X/Y, Cristais Z em Sun/Moon e o Tera Type em Scarlet/Violet.',
          ],
        },
      ],
    },
    en: {
      title: 'Mega Evolution, Z-Moves, Dynamax and Terastal: each generation’s special mechanics',
      description:
        'How Pokémon’s special battle mechanics work: Mega Evolution and Primal (generation 6), Z-Moves (7), Dynamax and Gigantamax (8) and Terastal (9), with each one’s rules.',
      summary:
        'Mega Evolution, Primal, Z-Moves, Dynamax, Gigantamax and Terastal, generation by generation.',
      intro:
        'Since generation 6, each new batch of games has brought a feature that changes battles and can only be used once per fight. They do not mix: each game has its own. Here is how each one works and where it appears.',
      sections: [
        {
          heading: 'Mega Evolution (generation 6)',
          paragraphs: [
            'It debuted in Pokémon X and Y. During battle, a Pokémon holding the right Mega Stone turns into its Mega form, with higher stats (100 more points in total) and sometimes a new type and ability. Mega Charizard X, for example, becomes Fire and Dragon.',
            'Only one Pokémon per battle can Mega Evolve, and the form lasts until the end of the fight. Since the Mega Stone takes the item slot, the Pokémon gives up items such as Leftovers. The mechanic returned in Pokémon Legends: Z-A and Pokémon Champions, with new Megas.',
          ],
        },
        {
          heading: 'Primal Reversion',
          paragraphs: [
            'In Omega Ruby and Alpha Sapphire, Groudon and Kyogre got Primal forms with the Red Orb and the Blue Orb. The change happens automatically when they enter battle and does not count as the team’s Mega Evolution. The Primal forms’ abilities create extreme weather that cancels Water or Fire moves.',
          ],
        },
        {
          heading: 'Z-Moves (generation 7)',
          paragraphs: [
            'In Sun, Moon, Ultra Sun and Ultra Moon, a Pokémon holding a Z-Crystal can turn a move of the crystal’s type into a Z-Move, a much stronger attack, once per battle. Status moves become versions with an extra bonus, such as restoring all HP or raising stats.',
            'Some Pokémon have exclusive Z-Crystals with signature moves, such as Pikachu’s Catastropika or Decidueye’s Sinister Arrow Raid.',
          ],
        },
        {
          heading: 'Dynamax and Gigantamax (generation 8)',
          paragraphs: [
            'In Sword and Shield, any Pokémon can grow for three turns, once per battle, in stadiums and Max Raids. While Dynamaxed it has double HP and its moves become Max Moves, which change the weather, terrain or stats depending on their type.',
            'Some species have a Gigantamax form, with its own look and an exclusive G-Max Move instead of one Max Move, such as Charizard’s G-Max Wildfire, which keeps dealing damage for a few turns.',
          ],
        },
        {
          heading: 'Terastal (generation 9)',
          paragraphs: [
            'In Scarlet and Violet, every Pokémon has a Tera Type. When it Terastallizes, once per battle, it has only that type on defense until the end of the fight, but keeps the STAB of its original types. If the Tera Type is one it already had, that type’s STAB rises to ×2.',
            'The big trick is surprise: a Dragonite that turns Normal loses its ×4 weakness to Ice, and a Water Pokémon that turns Grass starts resisting Electric. The move Tera Blast takes the user’s Tera Type. The DLC also added the Stellar type, which gives a damage boost once per move type.',
          ],
        },
        {
          heading: 'Why once per battle',
          paragraphs: [
            'All these mechanics share the same rule: one use per battle, with a single Pokémon. That creates a strategic choice: spend it early for an edge or save it to turn the game around. In the AdibDex Team Builder, each game only shows its own mechanic, like Mega Stones in X/Y, Z-Crystals in Sun/Moon and Tera Type in Scarlet/Violet.',
          ],
        },
      ],
    },
  },
  {
    slug: 'formas-regionais',
    updated: '2026-12-15',
    sprites: [10103, 10164, 10253],
    related: [
      { path: '/regional-forms/', pt: 'Todas as formas regionais', en: 'All regional forms' },
      { path: '/generation/7/', pt: 'Pokémon de Alola', en: 'Alola Pokémon' },
      {
        path: '/jogos/dailymon/',
        pt: 'Dailymon: formas regionais também valem',
        en: 'Dailymon: regional forms count too',
      },
    ],
    pt: {
      title: 'Formas regionais Pokémon: o que são e todas as de Alola, Galar, Hisui e Paldea',
      description:
        'O que são as formas regionais Pokémon, por que existem e a lista completa de Alola, Galar, Hisui e Paldea, com as evoluções novas que só as formas regionais têm.',
      summary: 'Por que existem e a lista de Alola, Galar, Hisui e Paldea, com as evoluções novas.',
      intro:
        'Uma forma regional é uma versão de um Pokémon conhecido que se adaptou ao ambiente de outra região. Ela tem a mesma espécie e o mesmo número na Pokédex, mas pode mudar de tipo, de habilidades, de atributos e até de linha evolutiva.',
      sections: [
        {
          heading: 'Por que elas existem',
          paragraphs: [
            'A ideia estreou em Sun e Moon, em 2016. Na história dos jogos, Pokémon de Kanto levados para as ilhas de Alola mudaram ao longo de gerações: o Vulpix do clima frio do topo das montanhas virou Gelo, e o Exeggutor, com sol o ano todo, cresceu até virar Grama e Dragão.',
            'Para quem joga, as formas regionais são um jeito de dar papel novo a Pokémon antigos. Muitos que eram fracos no competitivo ganharam espaço com o tipo novo.',
          ],
        },
        {
          heading: 'Alola (Sun e Moon): 18 formas',
          paragraphs: [
            'Todas de Pokémon de Kanto: Rattata, Raticate, Raichu, Sandshrew, Sandslash, Vulpix, Ninetales, Diglett, Dugtrio, Meowth, Persian, Geodude, Graveler, Golem, Grimer, Muk, Exeggutor e Marowak. Muitas ganharam tipos que antes não existiam nessas linhas, como o Ninetales de Gelo e Fada e o Marowak de Fogo e Fantasma.',
          ],
        },
        {
          heading: 'Galar (Sword e Shield): 19 formas',
          paragraphs: [
            'Meowth, Ponyta, Rapidash, Slowpoke, Slowbro, Slowking, Farfetch’d, Weezing, Mr. Mime, Articuno, Zapdos, Moltres, Corsola, Zigzagoon, Linoone, Darumaka, Darmanitan (com o Modo Zen próprio), Yamask e Stunfisk. Os pássaros lendários de Galar, por exemplo, trocaram Gelo, Elétrico e Fogo por Psíquico, Lutador e Sombrio.',
            'Galar foi a primeira região a dar evoluções novas que só as formas regionais têm: Perrserker (Meowth), Sirfetch’d (Farfetch’d), Mr. Rime (Mr. Mime), Cursola (Corsola), Obstagoon (Linoone) e Runerigus (Yamask).',
          ],
        },
        {
          heading: 'Hisui (Legends: Arceus): 16 formas',
          paragraphs: [
            'Hisui é a região de Sinnoh no passado, então as formas são as versões antigas dos Pokémon: Growlithe, Arcanine, Voltorb, Electrode, Typhlosion, Qwilfish, Sneasel, Samurott, Lilligant, Zorua, Zoroark, Braviary, Sliggoo, Goodra, Avalugg e Decidueye. Os três iniciais finais de Hisui ganharam um segundo tipo novo.',
            'Duas formas de Hisui têm evoluções próprias: Overqwil (Qwilfish) e Sneasler (Sneasel). O jogo trouxe também Wyrdeer, Kleavor, Ursaluna e Basculegion, evoluções novas de Pokémon que não mudaram de forma.',
          ],
        },
        {
          heading: 'Paldea (Scarlet e Violet): Wooper e Tauros',
          paragraphs: [
            'Paldea tem poucas formas regionais. O Wooper de Paldea é Veneno e Terra e evolui para Clodsire, um Pokémon novo. O Tauros de Paldea vem em três raças: a de Combate (Lutador), a Flamejante (Lutador e Fogo) e a Aquática (Lutador e Água).',
          ],
        },
        {
          heading: 'Como aparecem na AdibDex',
          paragraphs: [
            'Cada forma regional tem ficha própria, com tipos, atributos, habilidades e ataques, e aparece ao lado da forma original na ficha da espécie. A página de formas regionais reúne todas numa lista só.',
          ],
        },
      ],
    },
    en: {
      title:
        'Pokémon regional forms: what they are and every form from Alola, Galar, Hisui and Paldea',
      description:
        'What Pokémon regional forms are, why they exist and the full list from Alola, Galar, Hisui and Paldea, with the new evolutions only regional forms have.',
      summary:
        'Why they exist and the list from Alola, Galar, Hisui and Paldea, with new evolutions.',
      intro:
        'A regional form is a version of a known Pokémon that adapted to another region’s environment. It keeps the same species and Pokédex number, but can change its type, abilities, stats and even its evolution line.',
      sections: [
        {
          heading: 'Why they exist',
          paragraphs: [
            'The idea debuted in Sun and Moon, in 2016. In the games’ story, Kanto Pokémon brought to the Alola islands changed over generations: Vulpix from the cold mountaintops became Ice, and Exeggutor, with sun all year round, grew until it became Grass and Dragon.',
            'For players, regional forms are a way to give old Pokémon a new role. Many that were weak in competitive play found a place with their new type.',
          ],
        },
        {
          heading: 'Alola (Sun and Moon): 18 forms',
          paragraphs: [
            'All of them Kanto Pokémon: Rattata, Raticate, Raichu, Sandshrew, Sandslash, Vulpix, Ninetales, Diglett, Dugtrio, Meowth, Persian, Geodude, Graveler, Golem, Grimer, Muk, Exeggutor and Marowak. Many got types these lines never had, like the Ice and Fairy Ninetales and the Fire and Ghost Marowak.',
          ],
        },
        {
          heading: 'Galar (Sword and Shield): 19 forms',
          paragraphs: [
            'Meowth, Ponyta, Rapidash, Slowpoke, Slowbro, Slowking, Farfetch’d, Weezing, Mr. Mime, Articuno, Zapdos, Moltres, Corsola, Zigzagoon, Linoone, Darumaka, Darmanitan (with its own Zen Mode), Yamask and Stunfisk. Galar’s legendary birds, for example, swapped Ice, Electric and Fire for Psychic, Fighting and Dark.',
            'Galar was the first region to give new evolutions that only regional forms have: Perrserker (Meowth), Sirfetch’d (Farfetch’d), Mr. Rime (Mr. Mime), Cursola (Corsola), Obstagoon (Linoone) and Runerigus (Yamask).',
          ],
        },
        {
          heading: 'Hisui (Legends: Arceus): 16 forms',
          paragraphs: [
            'Hisui is the Sinnoh region in the past, so its forms are the old versions of Pokémon: Growlithe, Arcanine, Voltorb, Electrode, Typhlosion, Qwilfish, Sneasel, Samurott, Lilligant, Zorua, Zoroark, Braviary, Sliggoo, Goodra, Avalugg and Decidueye. Hisui’s three final starters got a new second type.',
            'Two Hisuian forms have their own evolutions: Overqwil (Qwilfish) and Sneasler (Sneasel). The game also brought Wyrdeer, Kleavor, Ursaluna and Basculegion, new evolutions of Pokémon that did not change form.',
          ],
        },
        {
          heading: 'Paldea (Scarlet and Violet): Wooper and Tauros',
          paragraphs: [
            'Paldea has few regional forms. Paldean Wooper is Poison and Ground and evolves into Clodsire, a new Pokémon. Paldean Tauros comes in three breeds: Combat (Fighting), Blaze (Fighting and Fire) and Aqua (Fighting and Water).',
          ],
        },
        {
          heading: 'How they show up on AdibDex',
          paragraphs: [
            'Every regional form has its own page, with types, stats, abilities and moves, and appears next to the original form on the species’ page. The regional forms page gathers them all in a single list.',
          ],
        },
      ],
    },
  },
  {
    slug: 'pokemon-champions',
    updated: '2026-12-15',
    sprites: [445, 727, 1000],
    related: [
      {
        path: '/teambuilder/',
        pt: 'Team Builder: modo competitivo do Champions',
        en: 'Team Builder: Champions competitive mode',
      },
      {
        path: '/guias/mecanicas-de-batalha/',
        pt: 'Guia: Mega Evolução e outras mecânicas',
        en: 'Guide: Mega Evolution and other mechanics',
      },
      { path: '/guias/tabela-de-tipos/', pt: 'Guia: tabela de tipos', en: 'Guide: type chart' },
    ],
    pt: {
      title: 'Pokémon Champions: formatos, Stat Points e como montar um time competitivo',
      description:
        'Guia do Pokémon Champions: nível 50, Stat Points no lugar de EVs e IVs, fórmula de atributos, formatos VGC (duplas) e BSS (simples), regras de time e o que um time de duplas precisa ter.',
      summary: 'Nível 50, Stat Points, formatos VGC e BSS e o que um time de duplas precisa ter.',
      intro:
        'O Pokémon Champions é o jogo feito para batalhas competitivas. Ele tira a parte de treino dos jogos principais, como procurar IVs e treinar EVs, e deixa o foco na montagem do time e nas decisões da batalha.',
      sections: [
        {
          heading: 'O que muda em relação aos jogos principais',
          list: [
            'Todos os Pokémon lutam no nível 50.',
            'Não existem IVs: todo Pokémon tem o máximo em todos os atributos.',
            'No lugar dos EVs, cada Pokémon recebe Stat Points (SP): 66 no total, com no máximo 32 num mesmo atributo.',
            'A natureza continua aumentando um atributo em 10% e reduzindo outro em 10%.',
            'Golpes com mais de 20 PP ficam com 20, e alguns golpes tiveram o poder ajustado.',
            'A Mega Evolução está de volta, inclusive com Megas novas, e só um Pokémon por batalha pode usá-la.',
          ],
          paragraphs: [],
        },
        {
          heading: 'A conta dos atributos',
          paragraphs: [
            'No nível 50, a conta fica simples. O HP é o atributo base + SP + 75. Os outros são (base + SP + 20), multiplicados por 1,1 se a natureza ajudar ou por 0,9 se atrapalhar, arredondando para baixo.',
            'Exemplo: um Pokémon de Velocidade base 100, com 32 SP em Velocidade e natureza que aumenta Velocidade, fica com (100 + 32 + 20) × 1,1 = 167. Com 0 SP e natureza neutra, ficaria com 120. Saber esses números ajuda a decidir quem precisa ser mais rápido do que quem.',
          ],
        },
        {
          heading: 'Formatos: VGC e BSS',
          paragraphs: [
            'O VGC (Video Game Championships) é o formato oficial de duplas: você leva 6 Pokémon, vê o time do adversário e escolhe 4 para a batalha, com dois em campo de cada lado. O BSS (Battle Stadium Singles) é o formato de simples: leva 6 e escolhe 3.',
            'As regras do time incluem a Species Clause (sem duas espécies iguais) e a Item Clause (sem dois itens iguais). O regulamento atual não permite lendários restritos nem Pokémon míticos, e no VGC as equipes são abertas: os dois jogadores veem golpes, itens e habilidades do adversário.',
          ],
        },
        {
          heading: 'O que um time de duplas precisa ter',
          paragraphs: [
            'Duplas é um jogo de controle do campo, e alguns golpes e habilidades aparecem em quase todo time bom:',
          ],
          list: [
            'Controle de velocidade: Tailwind dobra a Velocidade do seu lado por alguns turnos; Trick Room faz os mais lentos agirem primeiro.',
            'Fake Out: faz o alvo hesitar no primeiro turno, abrindo espaço para o parceiro preparar o campo.',
            'Protect: quase todo Pokémon leva, para se proteger enquanto o parceiro ataca ou o Tailwind passa.',
            'Redirecionamento: Follow Me e Rage Powder puxam os ataques para quem usou, protegendo o parceiro.',
            'Intimidate: reduz o Ataque dos dois adversários ao entrar.',
            'Ataques em área: golpes como Earthquake, Rock Slide e Heat Wave acertam os dois adversários ao mesmo tempo.',
          ],
        },
        {
          heading: 'Um jeito de começar',
          paragraphs: [
            'Escolha uma dupla que funcione bem junta, como um Pokémon que coloca Tailwind e um atacante que aproveita a Velocidade. Monte o resto para cobrir as fraquezas dessa dupla e as ameaças que mais aparecem. Teste, veja do que o time perde e ajuste um membro de cada vez.',
            'O Team Builder da AdibDex segue as regras do Champions: confere golpes e itens permitidos, calcula a Velocidade com os Stat Points e a natureza, mostra os Pokémon mais usados nas batalhas do Pokémon Showdown e aponta o que falta no time.',
          ],
        },
      ],
    },
    en: {
      title: 'Pokémon Champions: formats, Stat Points and how to build a competitive team',
      description:
        'Pokémon Champions guide: level 50, Stat Points instead of EVs and IVs, the stat formula, VGC (doubles) and BSS (singles) formats, team rules and what a doubles team needs.',
      summary: 'Level 50, Stat Points, VGC and BSS formats and what a doubles team needs.',
      intro:
        'Pokémon Champions is the game made for competitive battles. It removes the training part of the main games, like hunting IVs and training EVs, and keeps the focus on team building and battle decisions.',
      sections: [
        {
          heading: 'What changes from the main games',
          list: [
            'Every Pokémon battles at level 50.',
            'There are no IVs: every Pokémon has the maximum in all stats.',
            'Instead of EVs, each Pokémon gets Stat Points (SP): 66 in total, with at most 32 in a single stat.',
            'Nature still raises one stat by 10% and lowers another by 10%.',
            'Moves with more than 20 PP have 20, and some moves had their power adjusted.',
            'Mega Evolution is back, including new Megas, and only one Pokémon per battle can use it.',
          ],
          paragraphs: [],
        },
        {
          heading: 'The stat math',
          paragraphs: [
            'At level 50 the math is simple. HP is base stat + SP + 75. The others are (base + SP + 20), multiplied by 1.1 if the nature helps or by 0.9 if it hinders, rounded down.',
            'Example: a Pokémon with base 100 Speed, 32 SP in Speed and a Speed-raising nature ends up at (100 + 32 + 20) × 1.1 = 167. With 0 SP and a neutral nature, it would have 120. Knowing these numbers helps decide who needs to outspeed whom.',
          ],
        },
        {
          heading: 'Formats: VGC and BSS',
          paragraphs: [
            'VGC (Video Game Championships) is the official doubles format: you bring 6 Pokémon, see the opponent’s team and pick 4 for the battle, with two on the field on each side. BSS (Battle Stadium Singles) is the singles format: bring 6 and pick 3.',
            'Team rules include the Species Clause (no two of the same species) and the Item Clause (no two of the same item). The current regulation allows neither restricted legendaries nor mythical Pokémon, and VGC uses open team sheets: both players see the opponent’s moves, items and abilities.',
          ],
        },
        {
          heading: 'What a doubles team needs',
          paragraphs: [
            'Doubles is a game of field control, and a few moves and abilities show up on almost every good team:',
          ],
          list: [
            'Speed control: Tailwind doubles your side’s Speed for a few turns; Trick Room makes slower Pokémon move first.',
            'Fake Out: makes the target flinch on the first turn, giving the partner room to set up.',
            'Protect: almost every Pokémon carries it, to stay safe while the partner attacks or Tailwind runs out.',
            'Redirection: Follow Me and Rage Powder draw attacks to the user, protecting the partner.',
            'Intimidate: lowers both opponents’ Attack on entry.',
            'Spread moves: moves such as Earthquake, Rock Slide and Heat Wave hit both opponents at once.',
          ],
        },
        {
          heading: 'A way to start',
          paragraphs: [
            'Pick a pair that works well together, such as a Pokémon that sets Tailwind and an attacker that makes use of the Speed. Build the rest to cover that pair’s weaknesses and the most common threats. Test it, see what beats the team and adjust one member at a time.',
            'The AdibDex Team Builder follows Champions’ rules: it checks allowed moves and items, works out Speed with Stat Points and nature, shows the most used Pokémon in Pokémon Showdown battles and points out what the team is missing.',
          ],
        },
      ],
    },
  },
];

export const articlePath = (slug: string) => `${GUIDES_PATH}/${slug}`;

export const findArticle = (slug: string | undefined) =>
  ARTICLES.find((article) => article.slug === slug);
