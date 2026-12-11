// "Como jogar" guides of the games and the Team Builder. Shared by the app (GameGuide) and the
// Cloudflare Functions that serve these pages to crawlers (functions/), so keep this file free of
// '@/' imports and browser APIs.

export type GuideId =
  | 'jogos'
  | 'sudomon'
  | 'pokrillion'
  | 'quem-e-esse-pokemon'
  | 'dailymon'
  | 'mestre-pokemon'
  | 'tic-poke-toe'
  | 'randomizer'
  | 'teambuilder'
  | 'extras'
  | 'nuzlocke'
  | 'captura';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  list?: string[];
}

export interface GuideText {
  /** Page heading in the HTML served before JavaScript. */
  name: string;
  heading: string;
  sections: GuideSection[];
}

export const GUIDE_PATHS: Record<GuideId, string> = {
  jogos: '/jogos/',
  sudomon: '/jogos/sudomon/',
  pokrillion: '/jogos/pokrillion/',
  'quem-e-esse-pokemon': '/jogos/quem-e-esse-pokemon/',
  dailymon: '/jogos/dailymon/',
  'mestre-pokemon': '/jogos/mestre-pokemon/',
  'tic-poke-toe': '/jogos/tic-poke-toe/',
  randomizer: '/jogos/randomizer/',
  teambuilder: '/teambuilder/',
  extras: '/extras/',
  nuzlocke: '/extras/nuzlocke/',
  captura: '/extras/captura/',
};

const RARITY_PT =
  'A raridade vai de 0 (todo mundo lembra) a 100 e não depende do que outras pessoas responderam: ela mistura o quanto o Pokémon é conhecido (em quantos jogos apareceu, geração, se é inicial, lendário ou um ícone, uso no competitivo) com o quanto é fácil esquecer que ele cumpre a condição, como um tipo secundário, uma habilidade oculta, uma forma regional, o peso ou a cor.';
const RARITY_EN =
  'Rarity goes from 0 (everyone remembers it) to 100 and does not depend on what other people answered: it mixes how well known the Pokémon is (how many games it appeared in, generation, starter, legendary or icon, competitive usage) with how easy it is to forget that it meets the condition, such as a secondary type, a hidden ability, a regional form, its weight or its color.';
const DAILY_PT =
  'O desafio muda todo dia à meia-noite (horário de Brasília) e é o mesmo para todo mundo. O progresso fica salvo neste aparelho, sem conta nem login.';
const DAILY_EN =
  'The challenge changes every day at midnight (Brasília time) and is the same for everyone. Progress is saved on this device, with no account or login.';

/** What each Sudomon / Tic Poke Toe condition means, block by block. */
const CONDITIONS_PT: GuideSection = {
  heading: 'O que cada condição quer dizer',
  paragraphs: [
    'Cada bloco da grade mostra em cima o grupo da condição e embaixo o que ela pede. Abaixo da grade, a AdibDex lista as seis condições do dia com a regra completa.',
  ],
  list: [
    'Tipo: o Pokémon tem esse tipo, como primeiro ou segundo tipo.',
    'Região: a região de onde o Pokémon vem. Formas regionais contam na região da forma (Vulpix de Alola é de Alola).',
    'Estágio: o lugar na família. Não evolui (nem vem de outro Pokémon, como Tauros), Básico que evolui (Charmander), Estágio do meio (Charmeleon), Evolução final (Charizard) e Ainda evolui (qualquer um que não seja o último).',
    'Evolução: como o Pokémon chegou àquele estágio. Por pedra (Raichu), por troca (Alakazam), por amizade (Crobat), com item que não é pedra (Gliscor) ou ramificada, quando a família se divide em mais de um caminho (Eevee, Oddish).',
    'Categoria: grupos especiais. Lendário, Mítico e Inicial (o inicial de uma região ou as suas evoluções) no normal; no difícil também Pseudolendário (família não lendária com atributos 600, como Dragonite), Fóssil, Ultracriatura, Paradoxo e Bebê (como Pichu).',
    'Forma: Regional (Alola, Galar, Hisui ou Paldea), Mega Evolução (formas Primais não contam) e Gigantamax.',
    'Tipos: Tipo único (só um tipo) ou Dois tipos.',
    'Atributos: a soma dos atributos base, 600 ou mais, ou até 300.',
    'Peso e Altura: os números da Pokédex, como 100 kg ou mais, até 1 kg, 2 m ou mais e até 30 cm.',
    'Cor: a cor oficial da Pokédex, que nem sempre é a que salta aos olhos (Alakazam é marrom, Gliscor é roxo).',
    'Habilidade: o Pokémon pode ter essa habilidade; a habilidade oculta também vale.',
  ],
};
const CONDITIONS_EN: GuideSection = {
  heading: 'What each condition means',
  paragraphs: [
    'Each grid block shows the condition’s group on top and what it asks for below. Under the grid, AdibDex lists the day’s six conditions with the full rule.',
  ],
  list: [
    'Type: the Pokémon has that type, as its first or second type.',
    'Region: where the Pokémon comes from. Regional forms count in their form’s region (Alolan Vulpix is from Alola).',
    'Stage: its place in the family. Does not evolve (and does not come from another Pokémon, like Tauros), Basic that evolves (Charmander), Middle stage (Charmeleon), Final evolution (Charizard) and Not fully evolved (anything but the last stage).',
    'Evolution: how the Pokémon reached that stage. By stone (Raichu), by trade (Alakazam), by friendship (Crobat), by an item other than a stone (Gliscor) or branched, when the family splits into more than one path (Eevee, Oddish).',
    'Category: special groups. Legendary, Mythical and Starter (a region’s starter or its evolutions) in normal mode; hard mode adds Pseudo legendary (a non-legendary family with 600 stats, like Dragonite), Fossil, Ultra Beast, Paradox and Baby (like Pichu).',
    'Form: Regional (Alola, Galar, Hisui or Paldea), Mega Evolution (Primal forms do not count) and Gigantamax.',
    'Types: Single type or Two types.',
    'Base stats: the base stat total, 600 or more, or up to 300.',
    'Weight and Height: the Pokédex numbers, such as 100 kg or more, up to 1 kg, 2 m or more and up to 30 cm.',
    'Color: the official Pokédex color, which is not always the one that stands out (Alakazam is brown, Gliscor is purple).',
    'Ability: the Pokémon can have that ability; the hidden ability counts too.',
  ],
};

export const GUIDES: Record<GuideId, { pt: GuideText; en: GuideText }> = {
  jogos: {
    pt: {
      name: 'Jogos de Pokémon',
      heading: 'Sobre os jogos',
      sections: [
        {
          heading: 'Desafios diários feitos na AdibDex',
          paragraphs: [
            'Os jogos usam a mesma base de dados da Pokédex: tipos, habilidades, regiões, estágios e formas de evolução, altura, peso e cor de mais de mil Pokémon, formas regionais, Megas e Gigantamax. Cada um testa uma coisa diferente: memória de tipos e habilidades, reconhecer silhuetas, deduzir pelas pistas ou montar um time que aguente uma liga inteira.',
            DAILY_PT,
          ],
          list: [
            'Sudomon: uma grade 3 × 3 em que cada quadrado pede um Pokémon que cumpra duas condições.',
            'Quem é esse Pokémon?: a silhueta começa bem de perto e se afasta a cada erro.',
            'Dailymon: cada palpite revela pistas sobre o Pokémon secreto.',
            'Pokrillion: seis perguntas com muitas respostas certas; a resposta rara vale mais.',
            'Tic Poke Toe: jogo da velha para duas pessoas numa grade do Sudomon.',
            'Mestre Pokémon: monte um time entre opções aleatórias e enfrente ginásios, liga e campeão.',
          ],
        },
        {
          heading: 'Raridade das respostas',
          paragraphs: [
            `No Sudomon, no Pokrillion e no Tic Poke Toe, cada resposta certa tem uma raridade. ${RARITY_PT}`,
          ],
        },
      ],
    },
    en: {
      name: 'Pokémon games',
      heading: 'About the games',
      sections: [
        {
          heading: 'Daily challenges made by AdibDex',
          paragraphs: [
            'The games use the same data as the Pokédex: types, abilities, regions, evolution stages and methods, height, weight and color of over a thousand Pokémon, regional forms, Megas and Gigantamax. Each one tests something different: memory of types and abilities, recognizing silhouettes, deducing from clues or building a team that survives a whole league.',
            DAILY_EN,
          ],
          list: [
            'Sudomon: a 3 × 3 grid where each square asks for a Pokémon that meets two conditions.',
            "Who's That Pokémon?: the silhouette starts very close and zooms out at each miss.",
            'Dailymon: each guess reveals clues about the secret Pokémon.',
            'Pokrillion: six questions with many right answers; the rare answer is worth more.',
            'Tic Poke Toe: tic-tac-toe for two people on a Sudomon grid.',
            'Pokémon Master: build a team from random picks and face gyms, league and champion.',
          ],
        },
        {
          heading: 'Answer rarity',
          paragraphs: [
            `In Sudomon, Pokrillion and Tic Poke Toe, each right answer has a rarity. ${RARITY_EN}`,
          ],
        },
      ],
    },
  },
  sudomon: {
    pt: {
      name: 'Sudomon',
      heading: 'Como jogar o Sudomon',
      sections: [
        {
          heading: 'Regras',
          paragraphs: [
            'Cada linha e cada coluna da grade têm uma condição, como “tipo Fogo”, “de Kanto” ou “Pokémon inicial”. Escolha um quadrado e diga um Pokémon que cumpra a condição da linha e a da coluna ao mesmo tempo.',
            'São 9 palpites para 9 quadrados: um palpite errado também gasta uma tentativa. Cada Pokémon só pode ser usado uma vez na grade, e as formas contam como Pokémon próprios: Vulpix e Vulpix de Alola, Charizard, Mega Charizard X e Charizard Gigantamax são respostas diferentes, cada uma com os seus tipos. Megas e Gigantamax mantêm a região, a evolução e a categoria do Pokémon base.',
            'Cada bloco de condição diz o que pede (tipo, região, evolução, categoria…) e, ao passar o mouse ou escolher o quadrado, mostra a regra completa. As condições de evolução valem para como o Pokémon chegou àquele estágio: Raichu “evoluiu por pedra”, Alakazam “por troca”. A condição Mega Evolução não aceita formas Primais.',
          ],
        },
        CONDITIONS_PT,
        {
          heading: 'Modos normal e difícil',
          paragraphs: [
            'No modo normal, as condições são tipos, regiões, estágios e formas de evolução (pedra, troca, amizade), Mega Evolução e grupos fáceis de lembrar. No difícil, entram também habilidades, cor, peso, altura, atributos base, Gigantamax, evolução com item, evolução ramificada e grupos especiais, como Ultracriaturas e Pokémon Paradoxo.',
          ],
        },
        {
          heading: 'Pontuação',
          paragraphs: [
            `Cada acerto soma a raridade do Pokémon escolhido. ${RARITY_PT} Responder Pikachu num quadrado de tipo Elétrico vale pouco; lembrar de um Pokémon esquecido vale muito mais.`,
            'Ao terminar, toque num quadrado para ver as respostas possíveis, das mais raras às mais comuns, e compartilhe o resultado em forma de grade colorida.',
          ],
        },
      ],
    },
    en: {
      name: 'Sudomon',
      heading: 'How to play Sudomon',
      sections: [
        {
          heading: 'Rules',
          paragraphs: [
            'Each row and each column of the grid has a condition, such as “Fire type”, “from Kanto” or “starter Pokémon”. Pick a square and name a Pokémon that meets the row and the column at the same time.',
            'You have 9 guesses for 9 squares: a wrong guess also uses up a try. Each Pokémon counts only once on the grid, and forms count as their own Pokémon: Vulpix and Alolan Vulpix, Charizard, Mega Charizard X and Gigantamax Charizard are different answers, each with its own types. Megas and Gigantamax keep their base Pokémon’s region, evolution and category.',
            'Each condition block says what it asks for (type, region, evolution, category…) and shows the full rule when you hover it or pick the square. Evolution conditions are about how the Pokémon reached that stage: Raichu “evolved by stone”, Alakazam “by trade”. The Mega Evolution condition does not accept Primal forms.',
          ],
        },
        CONDITIONS_EN,
        {
          heading: 'Normal and hard modes',
          paragraphs: [
            'In normal mode, conditions are types, regions, evolution stages and methods (stone, trade, friendship), Mega Evolution and easy-to-remember groups. Hard mode adds abilities, color, weight, height, base stats, Gigantamax, evolution by item, branched evolution and special groups, such as Ultra Beasts and Paradox Pokémon.',
          ],
        },
        {
          heading: 'Scoring',
          paragraphs: [
            `Each right answer adds the rarity of the chosen Pokémon. ${RARITY_EN} Naming Pikachu for an Electric square is worth little; remembering a forgotten Pokémon is worth much more.`,
            'When you finish, tap a square to see the possible answers, from the rarest to the most common, and share your result as a colored grid.',
          ],
        },
      ],
    },
  },
  pokrillion: {
    pt: {
      name: 'Pokrillion',
      heading: 'Como jogar o Pokrillion',
      sections: [
        {
          heading: 'Regras',
          paragraphs: [
            'São seis perguntas por dia, cada uma com dezenas de respostas certas, como “um Pokémon do tipo Água e Voador” ou “um Pokémon com a habilidade Levitate”. Você tem uma única chance por pergunta.',
            'O desafio não é só acertar, é acertar com a resposta que pouca gente lembraria. Se o Pokémon não cumprir a pergunta, ela vale zero.',
          ],
        },
        {
          heading: 'Como os pontos são calculados',
          paragraphs: [
            `Cada resposta certa vale a raridade dela, de 0 a 100: a mesma escala do Sudomon. ${RARITY_PT}`,
            'A pontuação máxima do dia é 600. Depois de responder, a AdibDex mostra as respostas mais raras e as mais comuns de cada pergunta, para você descobrir o que deixou passar.',
          ],
        },
      ],
    },
    en: {
      name: 'Pokrillion',
      heading: 'How to play Pokrillion',
      sections: [
        {
          heading: 'Rules',
          paragraphs: [
            'There are six questions a day, each with dozens of right answers, such as “a Water and Flying Pokémon” or “a Pokémon with the Levitate ability”. You get a single shot per question.',
            'The challenge is not only to be right, but to be right with an answer few people would remember. If the Pokémon does not fit the question, it is worth zero.',
          ],
        },
        {
          heading: 'How points are calculated',
          paragraphs: [
            `Each right answer is worth its rarity, from 0 to 100: the same scale as Sudomon. ${RARITY_EN}`,
            "The day's top score is 600. After you answer, AdibDex shows the rarest and the most common answers to each question, so you find out what you missed.",
          ],
        },
      ],
    },
  },
  'quem-e-esse-pokemon': {
    pt: {
      name: 'Quem é esse Pokémon?',
      heading: 'Como jogar o Quem é esse Pokémon?',
      sections: [
        {
          heading: 'Regras',
          paragraphs: [
            'Todo dia há um Pokémon secreto, mostrado só como silhueta. No começo, a imagem está bem de perto e mostra apenas um pedaço do contorno. A cada palpite errado, ela se afasta um pouco e revela mais do formato. Qualquer Pokémon pode ser a resposta, inclusive formas regionais, Megas e Gigantamax.',
            'São 5 tentativas. Quanto antes você acertar, melhor o resultado, que pode ser compartilhado sem revelar a resposta.',
          ],
        },
        {
          heading: 'Nacional ou uma região',
          paragraphs: [
            'Escolha jogar com todos os Pokémon da Pokédex Nacional ou só com os de uma região, de Kanto a Paldea. Cada escolha tem o seu próprio Pokémon do dia, então dá para jogar várias vezes.',
            'Dica: preste atenção em detalhes do contorno, como orelhas, caudas e asas. Pokémon da mesma linha evolutiva costumam ter formas parecidas.',
          ],
        },
      ],
    },
    en: {
      name: "Who's That Pokémon?",
      heading: "How to play Who's That Pokémon?",
      sections: [
        {
          heading: 'Rules',
          paragraphs: [
            'Every day there is a secret Pokémon, shown only as a silhouette. At first the image is very close and shows just part of the outline. After each wrong guess it zooms out a bit and reveals more of the shape. Any Pokémon can be the answer, including regional forms, Megas and Gigantamax.',
            'You have 5 tries. The sooner you get it right, the better the result, which you can share without giving away the answer.',
          ],
        },
        {
          heading: 'National or one region',
          paragraphs: [
            'Choose to play with every Pokémon in the National Pokédex or only those of one region, from Kanto to Paldea. Each choice has its own Pokémon of the day, so you can play several times.',
            'Tip: watch the details of the outline, such as ears, tails and wings. Pokémon of the same evolution line often have similar shapes.',
          ],
        },
      ],
    },
  },
  dailymon: {
    pt: {
      name: 'Dailymon',
      heading: 'Como jogar o Dailymon',
      sections: [
        {
          heading: 'Regras',
          paragraphs: [
            'Todo dia há um Pokémon secreto. Diga qualquer Pokémon como palpite: a AdibDex compara o seu palpite com o secreto e mostra uma pista para cada característica. São 8 tentativas.',
          ],
          list: [
            'Tipos: verde se o tipo está certo, amarelo se o tipo existe mas na outra posição.',
            'Região: se errou, uma seta diz se a região do secreto é mais nova ou mais antiga. Formas regionais contam na região da forma (Raichu de Alola é de Alola).',
            'Evoluiu por: como o Pokémon chegou a esse estágio (nível, pedra, troca, amizade, item ou outro); “—” quando é básico. Amarelo se uma das formas coincide.',
            'Estágio de evolução, altura, peso e número na Pokédex Nacional: uma seta indica se o secreto é maior ou menor. Formas regionais têm o número da espécie (Raichu de Alola é o nº 26).',
          ],
        },
        {
          heading: 'Estratégia',
          paragraphs: [
            'Os primeiros palpites servem para cortar possibilidades: um Pokémon de tipo duplo de uma região do meio dá muita informação. Depois, use a evolução e as setas de altura, peso e número para fechar o cerco.',
            'Como no Quem é esse Pokémon?, dá para jogar com a Pokédex Nacional ou com uma região só, e cada escolha tem o seu Pokémon do dia.',
          ],
        },
      ],
    },
    en: {
      name: 'Dailymon',
      heading: 'How to play Dailymon',
      sections: [
        {
          heading: 'Rules',
          paragraphs: [
            'Every day there is a secret Pokémon. Name any Pokémon as a guess: AdibDex compares it with the secret one and shows a clue for each trait. You have 8 tries.',
          ],
          list: [
            'Types: green if the type is right, yellow if it exists but in the other slot.',
            "Region: if wrong, an arrow tells whether the secret one's region is newer or older. Regional forms count in their form's region (Alolan Raichu is from Alola).",
            'Evolved by: how the Pokémon reached its stage (level, stone, trade, friendship, item or other); “—” for a basic Pokémon. Yellow if one of the ways matches.',
            'Evolution stage, height, weight and National Pokédex number: an arrow tells whether the secret one is higher or lower. Regional forms have their species’ number (Alolan Raichu is No. 26).',
          ],
        },
        {
          heading: 'Strategy',
          paragraphs: [
            'The first guesses are for ruling things out: a dual-type Pokémon from a middle region gives a lot of information. Then use the evolution and the height, weight and number arrows to close in.',
            "As in Who's That Pokémon?, you can play with the National Pokédex or a single region, and each choice has its own Pokémon of the day.",
          ],
        },
      ],
    },
  },
  'mestre-pokemon': {
    pt: {
      name: 'Mestre Pokémon',
      heading: 'Como jogar o Mestre Pokémon',
      sections: [
        {
          heading: 'Monte o time',
          paragraphs: [
            'Escolha uma região e monte um time de 6 Pokémon. A cada rodada aparecem 3 opções aleatórias daquela região e você fica com uma. Se nenhuma servir, dá para sortear de novo duas vezes por jornada.',
            'Pense no time inteiro: tipos que se cobrem, atributos equilibrados e Pokémon que aguentem os líderes daquela região. De vez em quando aparece um lendário, uma Mega Evolução ou um Pokémon Paradoxo, e às vezes um shiny (1,25% de chance por Pokémon).',
          ],
        },
        {
          heading: 'A jornada',
          paragraphs: [
            'Com o time pronto, ele enfrenta os ginásios, a Elite Four e o campeão da região, em batalhas simuladas a partir dos tipos e dos atributos base de cada Pokémon. No fim, o time recebe uma nota de 0 a 100 e um destaque (MVP), o Pokémon que mais nocauteou.',
            'Os treinadores pensam nos tipos: cada um manda o Pokémon que o seu time enfrenta pior, e o seu time responde com o melhor confronto, guardando quem é a única resposta a uma ameaça que ainda vem.',
            'Com os 6 escolhidos, o jogo mostra "E se o motor escolhesse?": o time de maior nota que dava para montar com as mesmas opções de cada rodada (as escolhas diferentes das suas ficam marcadas) e a comparação dos atributos dos dois times (soma dos atributos base, nota, força, cobertura e defesa).',
            'Na mega região (Nacional), Magnara, só aparecem Pokémon totalmente evoluídos, não há novos sorteios e o caminho tem 18 ginásios e uma liga de campeões históricos. Em algumas regiões, quem vira campeão é chamado para um desafio secreto no Monte Prateado.',
          ],
        },
        {
          heading: 'Modo Hard',
          paragraphs: [
            'No Hard, todo treinador tem 6 Pokémon, com os times das revanches dos jogos (como os do Pokémon World Tournament), e não há novos sorteios. As regiões abrem uma de cada vez, de Kanto a Paldea: vire Mestre numa para liberar a próxima. Magnara só abre depois das nove.',
            'Cada região liberada mostra uma senha. Em outro aparelho, ou depois de limpar o navegador, digite a senha em "Tenho uma senha" para recuperar o progresso.',
          ],
        },
        {
          heading: 'Desafio do dia ou jornada livre',
          paragraphs: [
            'O desafio do dia tem as mesmas opções para todo mundo, então dá para comparar times com os amigos. A jornada livre sorteia opções novas a cada vez.',
          ],
        },
      ],
    },
    en: {
      name: 'Pokémon Master',
      heading: 'How to play Pokémon Master',
      sections: [
        {
          heading: 'Build the team',
          paragraphs: [
            'Choose a region and build a team of 6 Pokémon. Each round shows 3 random options from that region and you keep one. If none fits, you can reroll twice per journey.',
            'Think about the whole team: types that cover each other, balanced stats and Pokémon that can handle that region’s leaders. Now and then a legendary, a Mega Evolution or a Paradox Pokémon shows up, and sometimes a shiny (1.25% chance per Pokémon).',
          ],
        },
        {
          heading: 'The journey',
          paragraphs: [
            "Once the team is ready, it faces the region's gyms, Elite Four and champion, in battles simulated from each Pokémon's types and base stats. At the end, the team gets a score from 0 to 100 and an MVP, the Pokémon with the most knockouts.",
            'Trainers think about types: each one sends the Pokémon your team handles worst, and your team answers with the best matchup, keeping back the only answer to a threat still to come.',
            'With your 6 picked, the game shows "What if the engine picked?": the best-rated team that could be built from the same options in each round (picks different from yours are marked) and how the two teams compare in stats (base stat sum, rating, power, coverage and defense).',
            'In the mega region (National), Magnara, only fully evolved Pokémon show up, there are no rerolls and the path has 18 gyms and a league of historic champions. In some regions, whoever becomes champion is called to a secret challenge on Mt. Silver.',
          ],
        },
        {
          heading: 'Hard mode',
          paragraphs: [
            'In Hard, every trainer has 6 Pokémon, with their rematch teams from the games (like the Pokémon World Tournament ones), and there are no rerolls. Regions open one at a time, from Kanto to Paldea: become Master in one to unlock the next. Magnara opens only after all nine.',
            'Every unlocked region shows a password. On another device, or after clearing the browser, type it in "I have a password" to bring your progress back.',
          ],
        },
        {
          heading: 'Daily challenge or free journey',
          paragraphs: [
            'The daily challenge has the same options for everyone, so you can compare teams with friends. A free journey draws new options each time.',
          ],
        },
      ],
    },
  },
  'tic-poke-toe': {
    pt: {
      name: 'Tic Poke Toe',
      heading: 'Como jogar o Tic Poke Toe',
      sections: [
        {
          heading: 'Regras',
          paragraphs: [
            'É um jogo da velha para duas pessoas no mesmo aparelho: Vermelho contra Azul. O tabuleiro é uma grade do Sudomon, com uma condição em cada linha e em cada coluna.',
            'Na sua vez, escolha um quadrado livre e diga um Pokémon que cumpra a linha e a coluna. Acertou, o quadrado é seu; errou, perde a vez. Cada Pokémon só vale uma vez na partida.',
          ],
        },
        CONDITIONS_PT,
        {
          heading: 'Quem vence',
          paragraphs: [
            'Três quadrados em linha, coluna ou diagonal vencem. Se ninguém conseguir mais fechar uma linha (deu velha), ganha quem tiver a maior soma de raridade nos seus quadrados: responder com Pokémon pouco lembrados também é estratégia.',
            RARITY_PT,
          ],
        },
      ],
    },
    en: {
      name: 'Tic Poke Toe',
      heading: 'How to play Tic Poke Toe',
      sections: [
        {
          heading: 'Rules',
          paragraphs: [
            'It is tic-tac-toe for two people on the same device: Red against Blue. The board is a Sudomon grid, with a condition on each row and each column.',
            'On your turn, pick a free square and name a Pokémon that meets its row and column. Get it right and the square is yours; get it wrong and you lose your turn. Each Pokémon counts only once per match.',
          ],
        },
        CONDITIONS_EN,
        {
          heading: 'Who wins',
          paragraphs: [
            'Three squares in a row, column or diagonal win. If nobody can complete a line anymore (a tie), the player with the highest total rarity on their squares wins: answering with forgotten Pokémon is a strategy too.',
            RARITY_EN,
          ],
        },
      ],
    },
  },
  randomizer: {
    pt: {
      name: 'Randomizer de times Pokémon',
      heading: 'Como usar o Randomizer',
      sections: [
        {
          heading: 'Um time de 6 em um toque',
          paragraphs: [
            'Toque em Randomizar e a AdibDex sorteia seis Pokémon entre mais de mil espécies e formas regionais, cada um numa Poké Ball com seus tipos. Cada espécie aparece no máximo uma vez: Vulpix e Vulpix de Alola nunca vêm juntos no mesmo time.',
            'Serve para desafios como Nuzlocke e monotype, para sair do time de sempre ou para descobrir Pokémon que você nunca usou. Toque num Pokémon para abrir a ficha dele com tipos, fraquezas, atributos, habilidades e ataques.',
          ],
        },
        {
          heading: 'Filtros da Pokédex',
          paragraphs: [
            'Sem filtro, vale qualquer Pokémon. Com filtros, o sorteio usa só quem cumpre todos eles, com as mesmas opções das listas da Pokédex. Mudar as regras não mexe no time: o sorteio só acontece quando você toca num botão de randomizar.',
          ],
          list: [
            'Tipo: só tipo Água, por exemplo, ou Pokémon que tenham dois tipos escolhidos ao mesmo tempo.',
            'Fraquezas e vantagens: Pokémon fracos a um tipo ou que acertem um tipo com vantagem.',
            'Jogo: só Pokémon que dá para ter naquele jogo (Pokédex regional, encontros, evoluções e trocas dentro do jogo), os mesmos que o Team Builder aceita lá.',
            'Região, estágio de evolução e grupos como iniciais, lendários, míticos, Ultracriaturas, Paradoxo, bebês e fósseis.',
            'Mega Evolução e Gigantamax: com ou sem essas formas.',
          ],
        },
        {
          heading: 'Um de cada vez, com regras diferentes',
          paragraphs: [
            'Randomizar um sorteia só a próxima Poké Ball vazia, e o dado embaixo de cada Pokémon sorteia de novo só aquele. Assim dá para montar o time aos poucos: sorteie um lutador, trave, troque as regras (um tipo Fogo, depois um lendário de Johto) e sorteie o próximo.',
            'Gostou de algum? Trave-o e toque em Randomizar de novo: só os outros mudam. Quando o time estiver pronto, abra-o no Team Builder: ele abre no jogo escolhido no filtro (Champions no modo competitivo), e cada Pokémon já chega com natureza e golpes sugeridos daquele jogo, que você troca à vontade ou sorteia com Golpes aleatórios. Lá também dá para escolher habilidades e itens e ver a análise de fraquezas e cobertura.',
          ],
        },
      ],
    },
    en: {
      name: 'Pokémon team randomizer',
      heading: 'How to use the Randomizer',
      sections: [
        {
          heading: 'A team of 6 in one tap',
          paragraphs: [
            'Tap Randomize and AdibDex draws six Pokémon from over a thousand species and regional forms, each in a Poké Ball with its types. Each species shows up at most once: Vulpix and Alolan Vulpix never come in the same team.',
            'Use it for challenges such as Nuzlockes and monotype runs, to get out of your usual team or to find Pokémon you have never used. Tap a Pokémon to open its page with types, weaknesses, stats, abilities and moves.',
          ],
        },
        {
          heading: 'Pokédex filters',
          paragraphs: [
            'With no filter, any Pokémon goes. With filters, the draw only uses Pokémon that meet all of them, with the same options as the Pokédex lists. Changing the rules does not touch the team: drawing only happens when you tap a randomize button.',
          ],
          list: [
            'Type: only Water types, for example, or Pokémon that have two chosen types at once.',
            'Weaknesses and strengths: Pokémon weak to a type or that hit a type super effectively.',
            'Game: only Pokémon you can get in that game (regional Pokédex, encounters, evolutions and in-game trades), the same ones the Team Builder accepts there.',
            'Region, evolution stage and groups such as starters, legendaries, mythicals, Ultra Beasts, Paradox, babies and fossils.',
            'Mega Evolution and Gigantamax: with or without those forms.',
          ],
        },
        {
          heading: 'One at a time, with different rules',
          paragraphs: [
            'Randomize one draws only the next empty Poké Ball, and the die under each Pokémon redraws only that one. That way you can build the team bit by bit: draw a fighter, lock it, change the rules (a Fire type, then a Johto legendary) and draw the next one.',
            'Like one of them? Lock it and tap Randomize again: only the others change. When the team is ready, open it in the Team Builder: it opens in the game chosen in the filter (Champions in competitive mode), and each Pokémon arrives with a suggested nature and moves from that game, which you can change freely or draw with Random moves. There you can also pick abilities and items and see the weakness and coverage analysis.',
          ],
        },
      ],
    },
  },
  teambuilder: {
    pt: {
      name: 'Team Builder de Pokémon',
      heading: 'Como usar o Team Builder',
      sections: [
        {
          heading: 'Dois modos',
          paragraphs: [
            'No modo casual, monte um time para qualquer jogo da série: escolha o jogo e só aparecem os Pokémon e os golpes disponíveis nele. Os mods de Minecraft Cobblemon e Pixelmon também estão na lista, e o botão Exportar leva o time para dentro do mod. No modo competitivo, o time segue as regras do Pokémon Champions, em VGC (duplas) ou BSS (simples), no nível 50.',
          ],
        },
        {
          heading: 'Análise do time',
          paragraphs: [
            'Enquanto você escolhe Pokémon, golpes, habilidades e itens, a AdibDex analisa o time inteiro:',
          ],
          list: [
            'Defesa por tipo: quantos membros são fracos, resistentes ou imunes a cada um dos 18 tipos.',
            'Cobertura ofensiva: quais tipos os golpes escolhidos acertam com vantagem e quais ficam sem resposta.',
            'Velocidade no nível 50, para saber quem age primeiro.',
            'Funções em duplas e em simples, como quem controla a velocidade, quem dá suporte e quem causa dano.',
            'Pontos fortes, pontos fracos e as ameaças mais comuns do formato.',
          ],
        },
        {
          heading: 'Megas e shiny',
          paragraphs: [
            'Quem tem Mega Evolução ganha o campo Forma: escolha a Mega e o Pokémon passa a segurar a Mega Stone certa, com o item travado (para trocar o item, volte para a forma normal). Os tipos, atributos e a análise passam a ser os da Mega. O botão Shiny troca o sprite pelo shiny; é só a aparência, e fica salvo no link.',
          ],
        },
        {
          heading: 'Mecânicas e exclusivos de cada jogo',
          paragraphs: [
            'Com um jogo escolhido, o quadro "Neste jogo" mostra o que ele tem de próprio. Em Sun/Moon, os Cristais Z ficam num grupo à parte no campo Item, e cada golpe mostra o Movimento Z em que se transforma. Em Sword/Shield, cada golpe mostra o Max Move do Dynamax, e quem tem forma Gigantamax ganha um botão para ela, com o G-Max Move. Em Scarlet/Violet, cada membro tem seu Tipo Tera.',
            'Na escolha de Pokémon, filtros mostram só os nativos da região, as formas regionais e os exclusivos de cada versão (como "Só em Sword"), que também ganham uma etiqueta. Os exclusivos saem dos encontros de cada versão na PokeAPI; em Brilliant Diamond/Shining Pearl e Scarlet/Violet, das listas oficiais.',
          ],
        },
        {
          heading: 'Sugestões e estatísticas de uso',
          paragraphs: [
            'O Team Builder sugere parceiros que cobrem as fraquezas do time e, no competitivo, golpes, itens, naturezas e distribuições de Stat Points mais usados, a partir de estatísticas agregadas de uso de partidas ranqueadas. As regras e a legalidade de cada Pokémon seguem o Pokémon Showdown.',
          ],
        },
        {
          heading: 'Salvar e compartilhar',
          paragraphs: [
            'Não precisa de conta: o time fica salvo sozinho neste aparelho e no endereço da página. Para abrir em outro aparelho ou mandar para um amigo, toque em Copiar link; ao abrir, o time aparece completo, com prévia nos aplicativos de mensagem.',
            'O link copiado guarda o time do jeito que ele estava na hora em que você copiou. Se depois trocar um Pokémon, um golpe ou um item, o link antigo continua mostrando o time antigo: copie o link de novo para levar as mudanças.',
            'Para jogar no Pokémon Showdown, use "Exportar para o Showdown": o time aparece no texto de importação do Showdown, pronto para copiar e colar em "Import from text" no Teambuilder de lá.',
          ],
        },
      ],
    },
    en: {
      name: 'Pokémon Team Builder',
      heading: 'How to use the Team Builder',
      sections: [
        {
          heading: 'Two modes',
          paragraphs: [
            'In casual mode, build a team for any game in the series: pick the game and only the Pokémon and moves available in it show up. The Minecraft mods Cobblemon and Pixelmon are on the list too, and the Export button takes the team into the mod. In competitive mode, the team follows Pokémon Champions rules, in VGC (doubles) or BSS (singles), at level 50.',
          ],
        },
        {
          heading: 'Team analysis',
          paragraphs: [
            'As you pick Pokémon, moves, abilities and items, AdibDex analyzes the whole team:',
          ],
          list: [
            'Defense by type: how many members are weak, resistant or immune to each of the 18 types.',
            'Offensive coverage: which types the chosen moves hit super effectively and which are left unanswered.',
            'Speed at level 50, to know who moves first.',
            'Roles in doubles and singles, such as speed control, support and damage.',
            'Strengths, weaknesses and the most common threats of the format.',
          ],
        },
        {
          heading: 'Megas and shiny',
          paragraphs: [
            'Pokémon with a Mega Evolution get a Form field: pick the Mega and it holds the right Mega Stone, with the item locked (to change the item, go back to the regular form). Types, stats and the analysis follow the Mega. The Shiny button swaps the sprite for the shiny one; it is looks only, and it is saved in the link.',
          ],
        },
        {
          heading: 'Each game’s mechanics and exclusives',
          paragraphs: [
            'With a game chosen, the "In this game" panel shows what is unique to it. In Sun/Moon, Z-Crystals sit in their own group in the Item field, and each move shows the Z-Move it turns into. In Sword/Shield, each move shows its Dynamax Max Move, and Pokémon with a Gigantamax form get a button for it, with its G-Max Move. In Scarlet/Violet, each member has its Tera Type.',
            'When choosing a Pokémon, filters show only the region’s natives, the regional forms and each version’s exclusives (such as "Sword only"), which also get a tag. Exclusives come from each version’s encounters in PokeAPI; for Brilliant Diamond/Shining Pearl and Scarlet/Violet, from the official lists.',
          ],
        },
        {
          heading: 'Suggestions and usage stats',
          paragraphs: [
            'The Team Builder suggests partners that cover the team’s weaknesses and, in competitive mode, the most used moves, items, natures and Stat Point spreads, from aggregated usage statistics of ranked battles. Rules and legality of each Pokémon follow Pokémon Showdown.',
          ],
        },
        {
          heading: 'Save and share',
          paragraphs: [
            'No account needed: the team saves itself on this device and in the page address. To open it on another device or send it to a friend, tap Copy link; when opened, the whole team shows up, with a preview in messaging apps.',
            'A copied link keeps the team as it was when you copied it. If you later change a Pokémon, a move or an item, the old link still shows the old team: copy the link again to take the changes along.',
            'To play on Pokémon Showdown, use "Export to Showdown": the team shows up in Showdown’s import text, ready to copy and paste into "Import from text" in its Teambuilder.',
          ],
        },
      ],
    },
  },
  extras: {
    pt: {
      name: 'Extras: ferramentas para os jogos de Pokémon',
      heading: 'Sobre os Extras',
      sections: [
        {
          heading: 'Para quem está jogando agora',
          paragraphs: [
            'Os Extras são ferramentas para usar com o jogo aberto do lado: o Nuzlocke Tracker acompanha um desafio Nuzlocke rota por rota, e a Calculadora de Captura mostra qual Poké Ball tem mais chance de pegar o Pokémon que está na sua frente.',
            'Os dois usam os mesmos dados da Pokédex (tipos, peso, Velocidade base, taxa de captura e onde cada Pokémon aparece em cada jogo) e funcionam sem conta nem login.',
          ],
        },
      ],
    },
    en: {
      name: 'Extras: tools for the Pokémon games',
      heading: 'About the Extras',
      sections: [
        {
          heading: 'For when you are playing',
          paragraphs: [
            'The Extras are tools to use with the game open next to you: the Nuzlocke Tracker follows a Nuzlocke challenge route by route, and the Catch Rate Calculator shows which Poké Ball has the best chance of catching the Pokémon in front of you.',
            'Both use the same data as the Pokédex (types, weight, base Speed, catch rate and where each Pokémon shows up in each game) and work with no account or login.',
          ],
        },
      ],
    },
  },
  nuzlocke: {
    pt: {
      name: 'Nuzlocke Tracker',
      heading: 'Como usar o Nuzlocke Tracker',
      sections: [
        {
          heading: 'As regras do Nuzlocke',
          paragraphs: [
            'O Nuzlocke é um desafio criado pelos fãs para deixar os jogos principais mais difíceis e mais pessoais. As duas regras básicas: você só pode capturar o primeiro Pokémon que encontrar em cada rota ou lugar, e o Pokémon que desmaiar conta como morto e vai para a Box para sempre (ou é solto). Muita gente também dá apelido a todos, para criar laço com o time.',
            'Variações comuns: a cláusula de duplicatas (se o primeiro encontro for uma espécie que você já tem, vale o próximo), a cláusula de shiny (shiny sempre pode ser capturado) e jogar no modo de batalha Set, sem trocar de Pokémon depois de derrotar o do adversário.',
          ],
        },
        {
          heading: 'Registrando a sua run',
          paragraphs: [
            'Escolha o jogo, de Red/Blue a Scarlet/Violet, e adicione um encontro sempre que chegar num lugar novo, começando pelo inicial. A lista de lugares vem dos dados de encontros de cada jogo, com rotas em ordem numérica, e quando o lugar já tem encontro ele aparece marcado: na regra, vale só o primeiro. Lugares fora da lista (um presente, uma troca, um Pokémon fixo) entram em Outro lugar.',
            'Em cada encontro, toque em Escolher Pokémon: aparecem primeiro os Pokémon que dá para encontrar naquele lugar e, se precisar, a busca acha qualquer outro. Quando ele evoluir, use Trocar (evoluiu). Marque a situação de cada um:',
          ],
          list: [
            'Vivo: está no time.',
            'Na Box: vivo, mas guardado no PC.',
            'Derrotado: desmaiou e, pela regra, não volta a lutar.',
            'Escapou: o encontro foi gasto e nenhum Pokémon foi capturado (fugiu ou foi derrotado sem querer).',
          ],
        },
        {
          heading: 'Salvo no link e direto para a Liga',
          paragraphs: [
            'A run inteira fica guardada sozinha neste aparelho e no endereço da página, como os times do Team Builder. Para continuar em outro aparelho ou mostrar para os amigos, toque em Copiar link. Nada vai para um servidor.',
            'O link copiado guarda a run do jeito que ela estava na hora em que você copiou. Registrou um encontro novo ou mudou um status? Copie o link de novo, senão o link antigo abre a run antiga.',
            'Os sobreviventes (Vivo e Na Box) aparecem em Poké Balls no topo. Escolha até 6 e toque em Montar time no Team Builder: o time abre no mesmo jogo, com natureza e golpes sugeridos, e lá dá para ver fraquezas, cobertura e a nota do time antes da Liga.',
          ],
        },
      ],
    },
    en: {
      name: 'Nuzlocke Tracker',
      heading: 'How to use the Nuzlocke Tracker',
      sections: [
        {
          heading: 'The Nuzlocke rules',
          paragraphs: [
            'The Nuzlocke is a fan-made challenge that makes the main games harder and more personal. The two basic rules: you may only catch the first Pokémon you meet on each route or place, and a Pokémon that faints counts as dead and goes to the Box for good (or is released). Many players also nickname every Pokémon, to bond with the team.',
            'Common variations: the dupes clause (if the first encounter is a species you already have, the next one counts), the shiny clause (shinies can always be caught) and playing on the Set battle style, without switching after knocking out the opponent’s Pokémon.',
          ],
        },
        {
          heading: 'Logging your run',
          paragraphs: [
            'Pick the game, from Red/Blue to Scarlet/Violet, and add an encounter whenever you reach a new place, starting with your starter. The list of places comes from each game’s encounter data, with routes in numeric order, and a place that already has an encounter is marked: by the rules, only the first counts. Places outside the list (a gift, a trade, a fixed Pokémon) go under Another place.',
            'In each encounter, tap Choose Pokémon: the Pokémon you can meet in that place come first and, if needed, the search finds any other. When it evolves, use Change (evolved). Mark the status of each one:',
          ],
          list: [
            'Alive: in the party.',
            'In Box: alive, but stored in the PC.',
            'Fainted: it fainted and, by the rules, never fights again.',
            'Got away: the encounter was used up and no Pokémon was caught (it fled or was knocked out by accident).',
          ],
        },
        {
          heading: 'Saved in the link, straight to the League',
          paragraphs: [
            'The whole run saves itself on this device and in the page address, like Team Builder teams. To continue on another device or show your friends, tap Copy link. Nothing goes to a server.',
            'A copied link keeps the run as it was when you copied it. Logged a new encounter or changed a status? Copy the link again, or the old link opens the old run.',
            'Survivors (Alive and In Box) show up in Poké Balls at the top. Pick up to 6 and tap Build the team in the Team Builder: the team opens in the same game with suggested natures and moves, where you can check weaknesses, coverage and the team score before the League.',
          ],
        },
      ],
    },
  },
  captura: {
    pt: {
      name: 'Calculadora de Captura de Pokémon',
      heading: 'Como a chance de captura é calculada',
      sections: [
        {
          heading: 'O que entra na conta',
          paragraphs: [
            'Todo Pokémon tem uma taxa de captura de 3 (lendários como Mewtwo) a 255 (Caterpie, Rattata). Em cima dela, o jogo considera quanto HP sobrou, o status, a Poké Ball e, nos jogos mais novos, o nível e outros detalhes. A calculadora usa a fórmula da geração do jogo escolhido e mostra a chance de cada arremesso, de 0% a 100%.',
          ],
          list: [
            'HP: quanto menos HP, maior a chance. Com 1 HP a captura fica quase três vezes mais fácil do que com o HP cheio; False Swipe deixa o Pokémon com 1 HP sem derrotá-lo.',
            'Status: dormindo ou congelado multiplica a chance por 2 (por 2,5 da 5ª geração em diante); paralisado, queimado ou envenenado, por 1,5. Na 1ª geração os status somam uma chance de captura direta, e na 2ª um bug faz paralisia, queimadura e veneno não ajudarem.',
            'Nível: da 8ª geração em diante, Pokémon de nível baixo são mais fáceis (abaixo do nível 20 em Sword/Shield, do 13 em Scarlet/Violet), e Pokémon acima do que o seu time pode controlar ficam bem mais difíceis.',
            'Captura crítica: da 5ª geração em diante, quanto mais espécies capturadas na Pokédex, maior a chance de uma captura crítica, que só precisa de um balanço da Poké Ball.',
          ],
        },
        {
          heading: 'Cada Poké Ball numa linha',
          paragraphs: [
            'A lista mostra só as bolas que dá para conseguir e usar contra Pokémon selvagens naquele jogo, da melhor para a pior, com o bônus de cada uma. Bolas com condição (Dusk Ball à noite, Net Ball contra Água e Inseto, Quick Ball no primeiro turno, Timer Ball nos turnos longos, Level Ball pelo nível do seu Pokémon) usam a situação marcada acima e mostram quando o bônus está valendo.',
            'Em Gold, Silver e Crystal algumas bolas de Apricorn têm bugs famosos: a Moon Ball nunca dá bônus, a Love Ball funciona com o mesmo gênero em vez do oposto e a Fast Ball só ajuda contra Magnemite, Grimer e Tangela. A calculadora segue os jogos como eles são, com os bugs.',
          ],
        },
        {
          heading: 'Por que a chance é exata',
          paragraphs: [
            'Os números são os mesmos que o jogo sorteia: a fórmula de cada geração, com as mesmas etapas e arredondamentos. O HP máximo usa valores individuais médios, como num Pokémon selvagem que você acabou de encontrar; o HP restante muda a chance bem mais do que essa diferença.',
          ],
        },
      ],
    },
    en: {
      name: 'Pokémon Catch Rate Calculator',
      heading: 'How the capture chance is worked out',
      sections: [
        {
          heading: 'What goes into it',
          paragraphs: [
            'Every Pokémon has a catch rate from 3 (legendaries such as Mewtwo) to 255 (Caterpie, Rattata). On top of it, the game weighs remaining HP, status, the Poké Ball and, in newer games, the level and other details. The calculator uses the formula of the chosen game’s generation and shows the chance of each throw, from 0% to 100%.',
          ],
          list: [
            'HP: the less HP, the better the chance. At 1 HP a capture is almost three times easier than at full HP; False Swipe leaves a Pokémon at 1 HP without knocking it out.',
            'Status: asleep or frozen multiplies the chance by 2 (by 2.5 from generation 5 on); paralyzed, burned or poisoned, by 1.5. In generation 1 status adds a chance of an outright catch, and in generation 2 a bug makes paralysis, burns and poison not help.',
            'Level: from generation 8 on, low-level Pokémon are easier (below level 20 in Sword/Shield, 13 in Scarlet/Violet), and Pokémon above what your team can control get much harder.',
            'Critical capture: from generation 5 on, the more species caught in the Pokédex, the higher the chance of a critical capture, which needs only one shake of the ball.',
          ],
        },
        {
          heading: 'Every Poké Ball on its own row',
          paragraphs: [
            'The list only shows balls you can get and throw at wild Pokémon in that game, best to worst, with each one’s bonus. Balls with a condition (Dusk Ball at night, Net Ball against Water and Bug, Quick Ball on the first turn, Timer Ball in long battles, Level Ball by your Pokémon’s level) use the situation marked above and show when their bonus counts.',
            'In Gold, Silver and Crystal some Apricorn balls have famous bugs: the Moon Ball never gives a bonus, the Love Ball works with the same gender instead of the opposite and the Fast Ball only helps against Magnemite, Grimer and Tangela. The calculator follows the games as they are, bugs included.',
          ],
        },
        {
          heading: 'Why the chance is exact',
          paragraphs: [
            'The numbers are the ones the game rolls: each generation’s formula, with the same steps and rounding. Max HP uses average individual values, like a wild Pokémon you have just met; the remaining HP moves the chance much more than that difference.',
          ],
        },
      ],
    },
  },
};

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

/**
 * The page's content in the HTML served before JavaScript (Portuguese, like the other prerendered
 * pages): heading, summary, the guide and links to the other games. React replaces it on load.
 */
export function renderGuideHtml(id: GuideId, description: string): string {
  const text = GUIDES[id].pt;
  const sections = text.sections
    .map(
      (section) =>
        `<section><h2>${escapeHtml(section.heading)}</h2>` +
        section.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('') +
        (section.list
          ? `<ul>${section.list.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
          : '') +
        '</section>',
    )
    .join('');
  const links = (Object.keys(GUIDES) as GuideId[])
    .filter((other) => other !== id)
    .map((other) => `<a href="${GUIDE_PATHS[other]}">${escapeHtml(GUIDES[other].pt.name)}</a>`)
    .join(' · ');
  return `<main class="container prerender"><nav><a href="/">AdibDex</a> · <a href="/national/">Pokédex Nacional</a></nav>
    <article><h1>${escapeHtml(text.name)}</h1><p>${escapeHtml(description)}</p><h2>${escapeHtml(text.heading)}</h2>${sections}</article>
    <nav aria-label="Jogos, Team Builder e Extras">${links}</nav>
    <nav aria-label="Informações"><a href="/sobre/">Sobre</a> · <a href="/privacidade/">Privacidade</a></nav></main>`;
}
