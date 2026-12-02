export interface ChangelogEntry {
  version: string;
  date?: string;
  title: string;
  changes: string[];
  titleEn: string;
  changesEn: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.9.9',
    date: '2026-12-02',
    title: 'Jogos',
    titleEn: 'Games',
    changes: [
      'Nova página Jogos, com atalho na tela inicial e um desafio novo todo dia à meia-noite (horário de Brasília), igual para todo mundo.',
      'Sudomon: grade 3 × 3 de condições (tipos, regiões, estágios, lendários, Mega, habilidades, cor, peso e mais), modos normal e difícil; cada resposta vale a raridade dela.',
      'Pokrillion: seis perguntas com muitas respostas certas e uma chance cada; quanto menos lembrada a resposta, mais pontos.',
      'Quem é esse Pokémon?: pela silhueta, que se afasta a cada erro, ou por pistas (tipos, região, estágio, altura, peso e número), na Nacional ou numa região.',
      'Mestre Pokémon: monte o time com escolhas aleatórias (que podem vir shiny ou Mega Evoluídas) e siga a jornada pelos ginásios, Elite Four e campeão de cada região, com os times dos jogos; na mega região, 18 ginásios e a Liga das Lendas.',
      'Tic Poke Toe: jogo da velha numa grade do Sudomon, Vermelho contra Azul; se der velha, ganha quem deu as respostas mais raras.',
      'Raridade calculada pela fama do Pokémon e por quão fácil é esquecer que ele cumpre a condição, sem depender do que outras pessoas escolheram.',
      'X para limpar de uma vez as caixas de busca.',
      'Team Builder casual: "O que achei do seu time", com nota de 0 a 100 (força, cobertura, defesa e equilíbrio), pontos fortes, pontos fracos e dicas.',
    ],
    changesEn: [
      'New Games page, with a shortcut on the home screen and a new challenge every day at midnight (Brasília time), the same for everyone.',
      'Sudomon: 3 × 3 grid of conditions (types, regions, stages, legendaries, Mega, abilities, color, weight and more), normal and hard modes; each answer is worth its rarity.',
      'Pokrillion: six questions with many right answers and one shot each; the less remembered the answer, the more points.',
      "Who's that Pokémon?: by silhouette, zooming out at every miss, or by clues (types, region, stage, height, weight and number), National or by region.",
      'Pokémon Master: build a team from random picks (which may come shiny or Mega Evolved) and follow the journey through the gyms, Elite Four and champion of each region, with the teams from the games; in the mega region, 18 gyms and the Legends League.',
      'Tic Poke Toe: tic-tac-toe on a Sudomon grid, Red against Blue; in a tie, the rarer answers win.',
      'Rarity worked out from how famous the Pokémon is and how easy it is to forget that it fits, not from what other people picked.',
      'An X to clear search boxes in one tap.',
      'Casual Team Builder: "What I think of your team", with a 0–100 score (power, coverage, defense and balance), strengths, weak spots and tips.',
    ],
  },
  {
    version: '0.9.8',
    date: '2026-11-29',
    title: 'Team Builder, busca na tela inicial e fichas redesenhadas',
    titleEn: 'Team Builder, home search and redesigned records',
    changes: [
      'Team Builder: modo casual para qualquer jogo, só com Pokémon que dá para obter nele (tipos, cobertura e sugestões) e modo competitivo de Pokémon Champions (VGC e simples) com Stat Points, funções em duplas, velocidade, ameaças e parceiros do ladder. O time fica salvo no próprio link e no aparelho, com sugestões de golpes, itens, natureza e Stat Points.',
      'Ataques de pré-evolução: na ficha da Pokédex (seção própria) e no Team Builder casual, marcados como aprendidos antes de evoluir. Natureza recomendada nos dois modos.',
      'Filtro de jogos sem Red/Green e Blue japoneses, Colosseum e XD, que só repetiam dados de outros jogos.',
      'Busca na tela inicial com resultados ao vivo e link para ver tudo na Pokédex Nacional.',
      'Busca por tipo em todas as listas; ataques são buscados a partir de 4 letras ou pelo nome completo.',
      'Linha evolutiva redesenhada, com o método atual de evolução em destaque.',
      'Nova seção Formas na ficha, reunindo variantes, Mega/Primal e Gigantamax.',
      'Sprites em pixel em todas as grades e arte oficial nas fichas, sem misturar estilos.',
      'O shiny ligado numa lista continua ligado ao abrir a ficha.',
      'Paginado/Todos também em Mega, Gigantamax e formas regionais.',
      'Ataques aprendidos em Pokémon Legends: Z-A, com o jogo disponível no filtro do catálogo.',
      'Habilidades de Golisopod Mega e Baxcalibur Mega e peso de Dipplin corrigidos conforme a PokeAPI.',
    ],
    changesEn: [
      'Team Builder: casual mode for any game, only with Pokémon you can get in it (types, coverage and suggestions) and a Pokémon Champions competitive mode (VGC and singles) with Stat Points, doubles roles, speed, threats and ladder partners. The team is saved in the link and on the device, with move, item, nature and Stat Point suggestions.',
      'Pre-evolution moves: in the Pokédex record (own section) and in the casual Team Builder, marked as learned before evolving. Recommended nature in both modes.',
      'Game filter without the Japanese Red/Green and Blue, Colosseum and XD, which only repeated data from other games.',
      'Home search with live results and a link to see everything in the National Pokédex.',
      'Search by type in every list; moves are searched from 4 letters or by their full name.',
      'Redesigned evolution chain, highlighting the current evolution method.',
      'New Forms section on records, gathering variants, Mega/Primal and Gigantamax.',
      'Pixel sprites in every grid and official artwork on records, never mixing styles.',
      'Shiny turned on in a list stays on when opening a record.',
      'Paged/All controls also on Mega, Gigantamax and regional forms.',
      'Moves learned in Pokémon Legends: Z-A, with the game available in the catalog filter.',
      'Golisopod Mega and Baxcalibur Mega abilities and Dipplin weight corrected to match PokeAPI.',
    ],
  },
  {
    version: '0.9.7',
    date: '2026-11-13',
    title: 'Navegação mais prática',
    titleEn: 'Smoother navigation',
    changes: [
      'Digite o número da página para navegar pelo catálogo, inclusive no celular.',
      'O botão Lista retorna ao catálogo de origem, incluindo a Pokédex Nacional e as regiões.',
      'A barra de pesquisa e os controles de navegação seguem o visual da Pokédex.',
      'A ilustração do globo da Pokédex Nacional foi refinada.',
    ],
    changesEn: [
      'Enter a page number to navigate the catalog, including on mobile.',
      'The List button returns to the original catalog, including the National Pokédex and regions.',
      'The search bar and navigation controls match the Pokédex design.',
      'The National Pokédex globe illustration has been refined.',
    ],
  },
  {
    version: '0.9.6',
    date: '2026-11-06',
    title: 'Navegação e informações mais claras',
    titleEn: 'Clearer navigation and information',
    changes: [
      'O jogo escolhido no catálogo acompanha a navegação pelos Pokémon e já é selecionado na lista de ataques.',
      'O sumário da página do Pokémon acompanha a rolagem e posiciona os títulos das seções de forma mais clara.',
      'Botões e filtros dos catálogos seguem o visual dos controles da Pokédex, com uma nova figurinha para a Pokédex Nacional.',
      'Condições de evolução idênticas não aparecem repetidas.',
      'Nova página para endereços não encontrados e melhorias nos resultados de busca e no compartilhamento de páginas.',
    ],
    changesEn: [
      'The game selected in the catalog stays selected in the move list and while navigating between Pokémon.',
      'The Pokémon page index stays visible while scrolling and positions section headings more clearly.',
      'Catalog buttons and filters match the Pokédex controls, with a new illustration for the National Pokédex.',
      'Identical evolution requirements are no longer shown more than once.',
      'A new page for missing addresses and improvements to search results and page sharing.',
    ],
  },
  {
    version: '0.9.5',
    date: '2026-11-03',
    title: 'Detalhes mais claros em qualquer tela',
    titleEn: 'Clearer details on every screen',
    changes: [
      'Página do Pokémon reorganizada com atalhos para habilidades, atributos, fraquezas, evoluções, formas, ataques e localizações.',
      'Ataques com seletor de jogo, filtros por método, busca e cartões compactos no celular.',
      'Cada ramificação evolutiva mostra origem, destino e condição, mantendo os caminhos seguintes agrupados.',
      'Cartões mais compactos e com contornos mais visíveis em telas pequenas.',
    ],
    changesEn: [
      'The Pokémon detail page now has shortcuts to abilities, stats, type matchups, evolution, forms, moves, and locations.',
      'Move lists now include a game selector, learning methods, search, and compact mobile cards.',
      'Each evolution branch shows its source, destination, and requirements, with later paths grouped beneath it.',
      'Cards are more compact, with clearer outlines on small screens.',
    ],
  },
  {
    version: '0.9.4',
    date: '2026-10-31',
    title: 'Ataques, jogos, evoluções e navegação',
    titleEn: 'Moves, games, evolution, and navigation',
    changes: [
      'Busca por ataques aprendidos em todos os catálogos, combinada com os filtros existentes. Pesquise nomes como Surf e Thunderbolt.',
      'Tags abaixo do nome mostram os jogos em que cada ataque pesquisado pode ser aprendido.',
      'Seletor de jogo com pesquisa por nome, opções adaptadas ao celular e remoção rápida do filtro: resultados e tags respeitam o jogo escolhido, preservado ao voltar dos detalhes.',
      'A National Dex usa os mesmos controles das regiões: Paginado/Todos, paginação acima e abaixo da lista e Voltar ao topo.',
      'Linha evolutiva com ilustrações em destaque, halos nas cores dos tipos e um percurso mais fluido; métodos nas setas, ramificações identificadas e alternativas expansíveis.',
      'Metadados de busca, identificação da AdibDex e sitemap configurados para adibdex.netlify.app.',
      'Os ataques consideram todos os jogos e métodos registrados na fonte; a disponibilidade varia conforme o jogo selecionado.',
    ],
    changesEn: [
      'Search for learned moves across all catalogs alongside the existing filters. Try names such as Surf or Thunderbolt.',
      'Tags below each Pokémon name show which games teach the searched move.',
      'The game selector supports search, mobile-friendly options, and quick filter removal. Results and tags follow the selected game, which is kept when returning from a detail page.',
      'The National Pokédex now uses the same controls as regional pages: paged or all-at-once views, pagination above and below the list, and a back-to-top button.',
      'The evolution chain has larger artwork, type-colored halos, clearer paths, requirements on arrows, labeled branches, and expandable alternatives.',
      'Search metadata, AdibDex identity, and the sitemap now use adibdex.netlify.app.',
      'Move results include every game and learning method recorded by the source; availability varies by selected game.',
    ],
  },
  {
    version: '0.9.3',
    date: '2026-09-05',
    title: 'Mais personalidade nos textos',
    titleEn: 'A more distinctive type style',
    changes: [
      'Títulos, nomes, números e descrições com estilos compartilhados na página inicial, catálogos e detalhes.',
      'Melhor contraste dos textos sobre imagens, etiquetas para os dados e leitura completa de nomes longos.',
    ],
    changesEn: [
      'Shared typography for titles, names, numbers, and descriptions across the home page, catalogs, and detail pages.',
      'Improved contrast over images, clearer data labels, and better handling of long names.',
    ],
  },
  {
    version: '0.9.2',
    date: '2026-09-05',
    title: 'Um novo visual para evoluir',
    titleEn: 'A new look for evolution',
    changes: [
      'Quadro evolutivo com moldura de Pokédex, cards coloridos pelos tipos e conexões mais definidas.',
      'Destaque do Pokémon atual, detalhes próprios para o modo shiny e temas claro e escuro.',
    ],
    changesEn: [
      'Evolution diagrams now have a Pokédex frame, type-colored cards, and clearer connections.',
      'The current Pokémon is highlighted, with dedicated shiny styling and light and dark themes.',
    ],
  },
  {
    version: '0.9.1',
    date: '2026-09-05',
    title: 'Evoluções mais claras',
    titleEn: 'Clearer evolution paths',
    changes: [
      'Novidades em uma faixa discreta, com o histórico aberto somente quando solicitado.',
      'Quadro evolutivo adaptável às ramificações de cada espécie, incluindo Eevee e Wurmple.',
      'Mega, Primal e Gigantamax aparecem somente para a espécie que está sendo consultada.',
    ],
    changesEn: [
      'Updates are shown in a compact strip, with history available on demand.',
      'Evolution diagrams now adapt to each species’ branches, including Eevee and Wurmple.',
      'Mega, Primal, and Gigantamax forms only appear for the species being viewed.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-09-05',
    title: 'Novas formas de explorar',
    titleEn: 'New ways to explore',
    changes: [
      'Busca por habilidades normais e ocultas em todos os catálogos.',
      'Catálogo atualizado da PokeAPI, com data de conferência e novas formas detectadas automaticamente.',
      'Linha evolutiva redesenhada, com ramos, condições alternativas e formas especiais organizadas.',
      'Barra de busca, filtros, paginação e estilos compartilhados entre as páginas.',
      'Histórico de novidades disponível na página inicial.',
    ],
    changesEn: [
      'Search for regular and hidden abilities across all catalogs.',
      'Catalog data is refreshed from PokéAPI, with a check date and newly detected forms.',
      'The evolution chain has been redesigned with branches, alternate requirements, and organized special forms.',
      'Search, filters, pagination, and styles are shared across pages.',
      'Release history is available on the home page.',
    ],
  },
  {
    version: '0.8.0',
    title: 'Navegação e estabilidade',
    titleEn: 'Navigation and stability',
    changes: [
      'Persistência de filtros, página e modo shiny ao voltar dos detalhes.',
      'Catálogo compacto, tratamento de falhas e cancelamento seguro de requisições.',
      'Reorganização dos módulos, testes automatizados e atualização das ferramentas.',
    ],
    changesEn: [
      'Filters, page number, and shiny mode persist when returning from detail pages.',
      'Compact catalog cards, improved error handling, and safe request cancellation.',
      'Modules reorganized, automated tests added, and tooling updated.',
    ],
  },
];

export const VERSION_INFO = { version: CHANGELOG[0].version, changes: CHANGELOG[0].changes };
