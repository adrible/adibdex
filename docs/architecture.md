# Arquitetura e decisões

Aplicação estática React + TypeScript. Não há backend próprio, autenticação, banco de dados ou segredo necessário para executar o projeto.

## Fluxo de dados

1. As rotas são carregadas sob demanda pelo React Router.
2. Listagens nacional, por geração, regionais, Mega e Gmax consultam o catálogo compacto em `public/data/catalog.json`. Não fazem uma requisição por Pokémon.
3. `features/catalog` valida e migra o estado salvo, combina busca por nome/número/habilidade (inclusive oculta)/ataque aprendido com filtros, ordena e pagina. A busca usa os nomes oficiais em inglês, normaliza acentos, caixa, espaços e hífens; não traduz habilidades ou ataques nem faz novas chamadas HTTP. A página salva só é limitada após uma resposta bem-sucedida. Navegação de detalhes recebe a lista filtrada completa.
4. Detalhes, encontros, habilidades, ataques e evoluções continuam consultando a PokeAPI sob demanda. React Query controla estados de carregamento, erro, retry e cache de UI.
5. O transporte compartilhado valida respostas com Zod, limita a seis operações simultâneas e aplica timeout de 15 segundos após sair da fila. Consumidores compartilham a requisição, mas só a saída do último consumidor cancela o transporte. Erros não entram no cache.

## Organização

| Pasta                  | Responsabilidade                                                               |
| ---------------------- | ------------------------------------------------------------------------------ |
| `src/pages`            | Composição de rotas e apresentação específica de cada catálogo                 |
| `src/components`       | Interface reutilizável; `catalog`, `filters` e `evolution` agrupam suas partes |
| `src/features/catalog` | Estado validado, migração, filtros e paginação compartilhados                  |
| `src/lib/pokemon`      | Tipos e classificações editoriais mantidas pelo produto                        |
| `src/lib/pokeapi`      | Transporte, schemas e projeções por recurso                                    |
| `src/test` / `e2e`     | Testes unitários, integração de hooks e navegação em Chromium                  |
| `scripts`              | Geração do catálogo, das páginas de SEO e do sitemap                           |
| `public`               | Somente arquivos usados na distribuição estática                               |

`src/lib/pokeapi.ts` é uma fachada pública de exports, não um módulo com todas as responsabilidades.

`CatalogPageShell`, `CatalogBrowser`, `CatalogToolbar` e `CatalogPagination` centralizam layout, estados da consulta, busca e controles. As páginas definem somente o recorte de dados, o título e a descrição. Seus estilos e os do changelog ficam em `src/index.css`. O quadro evolutivo compartilha `components/evolution/evolution.css` entre linhas simples, ramos e formas especiais; esse CSS é carregado junto à página de detalhes. Seus cards usam as cores dos tipos oficiais, com fallback neutro, destaque do Pokémon atual, detalhes do modo shiny e suporte a movimento reduzido. A inicial e todos os catálogos compartilham `PokedexFrame`: moldura vermelha, tela azul quadriculada e botões com contorno branco. Fundos ilustrados antigos foram removidos.

A tipografia é aplicada por classes explícitas (`site-display`, `section-title`, `text-support`, `text-code`), sem sobrescrever globalmente todos os títulos ou parágrafos. A página inicial, os catálogos, os detalhes e o rodapé compartilham esses estilos. A tipografia pixelizada e o contraste são compartilhados pela tela azul. Nomes longos podem quebrar linha em vez de serem truncados. As classes antigas de texto branco com sombra, sem consumidores, foram substituídas.

O changelog é mantido em `src/lib/version.ts`; o rodapé consome a mesma versão. Na página inicial, uma faixa compacta permite abrir/fechar as novidades. Os metadados são consultados apenas ao abrir, pelo mesmo transporte/cache do catálogo, exibindo datas reais de conferência e da revisão da fonte.

## Regras preservadas

- Estágio evolutivo ausente significa **Básico**. As formas alternativas continuam sem enriquecimento de estágio; não se deve deduzir outro estágio automaticamente.
- As bases nacionais têm estágio calculado pelos predecessores presentes no snapshot oficial. O terceiro estágio e os posteriores são agrupados em `stage2`, como antes.
- Mega e Gmax usam a disponibilidade por espécie calculada dos registros oficiais do catálogo. As listas editoriais ficam apenas como fallback para objetos legados sem esses atributos. A ordenação por número agrupa formas após sua base, inclusive na ordem decrescente.
- Classificações especiais são listas editoriais do projeto. Não foram redefinidas nesta refatoração.
- Filtros invisíveis em determinada tela não restringem seus resultados.

## Atualização do catálogo

`npm run data:generate` usa dez CSVs do repositório oficial [PokeAPI/pokeapi](https://github.com/PokeAPI/pokeapi/tree/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv), fixados por SHA completo: Pokémon, espécies, tipos, vínculos de tipos, atributos, habilidades, vínculos de habilidades, ataques, aprendizados e grupos de versões. Cada ataque preserva os grupos de versões em que é aprendido para exibir tags nos cards durante a busca. Listas de jogos repetidas são armazenadas uma única vez em `gameSets`; os índices em `moveGames` acompanham a ordem de `moves` e são validados e decodificados ao carregar. Os ataques são deduplicados por ID de Pokémon e incluem todos os jogos e métodos registrados, sem herança entre formas. O JSON (schema v2) registra `generatedAt`, `sourceUpdatedAt` e a URL da revisão. A geração valida os 1.025 IDs nacionais, duplicatas, atributos e habilidades das bases antes de substituir o arquivo.

Para atualizar, execute `npm run data:update`. O script resolve o HEAD oficial uma única vez e baixa todos os CSVs daquele mesmo SHA, evitando misturar revisões. É possível reproduzir uma revisão com `POKEAPI_DATA_REVISION` e `npm run data:generate`. Revise o diff e execute os testes antes de publicar. Não há consulta de dados durante `npm run build` ou CI normal. GitHub/API pública precisam estar acessíveis; limites de requisições ou falhas interrompem a geração sem substituir o catálogo anterior.

O snapshot gerado em 29/11/2026 tem 1.216 registros. A revisão da fonte é de 23/11/2026 e acrescenta os aprendizados de ataques de Legends: Z-A (`legends-za`), as habilidades de Mega Golisopod e Mega Baxcalibur e a correção do peso de Dipplin. Ao incluir um grupo de versões novo, adicione o nome dele em `VERSION_GROUP_NAMES`; o seletor de jogos só lista grupos com nome cadastrado. A descoberta de formas usa os identificadores oficiais de formas regionais, Mega/Primal e Gmax, incluindo `meowstic-male-mega` e `meowstic-female-mega`, sem depender de uma lista manual de slugs. Formas alternativas sem habilidade na fonte mantêm a lista vazia; não recebem habilidades inventadas ou herdadas automaticamente. O catálogo continua limitado às 1.025 espécies nacionais suportadas pelo produto; uma nova geração exige revisar esse limite. Um snapshot não acompanha publicações futuras sem regeneração e publicação.

## Dados do Team Builder (Pokémon Champions)

`npm run data:teambuilder` gera `public/data/teambuilder/champions.json` cruzando três fontes:

- **Pokémon Showdown** (MIT), fixado por SHA em `PS_DATA_REVISION`: Pokémon legais, golpes aprendidos, golpes rebalanceados (PP no máximo 20), itens, habilidades e tabela de tipos do mod `champions`. O script baixa só `data/` por clone esparso e lê os arquivos TypeScript diretamente com o Node.
- **Catálogo da PokeAPI** (`catalog.json`): cada Pokémon recebe o `dexId` do AdibDex, usado para nome e sprite. Os IDs do Showdown (`charizardmegax`) são comparados sem hífens com os da PokeAPI (`charizard-mega-x`); formas padrão usam o número da espécie, e `ALIASES` cobre as poucas exceções. Formas que não existem no catálogo (Rotom, Lycanroc etc.) recebem `approxSprite`. Diferenças de golpes em relação à PokeAPI aparecem como aviso, porque o Showdown costuma estar mais atualizado.
- **Estatísticas de uso do Smogon** (números agregados do ladder; análises e sets escritos do Smogon não são usados): `champions-<formato>-usage.json` com uso, golpes, itens, habilidades, parceiros, spreads (natureza e Stat Points) e ameaças do mês anterior, no corte 1630. Use `--usage AAAA-MM` para outro mês ou `--no-usage` para pular. Se o download falhar, o arquivo anterior é mantido.

As regras de cálculo ficam em `rules` (nível 50, 66 Stat Points, no máximo 32 por atributo). Rode de novo a cada nova regulation e uma vez por mês para atualizar o uso.

### Mods de Minecraft (Cobblemon e Pixelmon)

`npm run data:mods` gera `public/data/teambuilder/mods.json` (o workflow mensal roda junto). Do **Cobblemon** (código aberto, MPL-2.0, fixado na tag `COBBLEMON_TAG`), o script baixa por clone esparso só os arquivos de espécie e os nomes em inglês, e guarda: quais Pokémon e formas regionais estão no mod (`implemented`), as palavras do comando (`vulpix alolan`), a diferença dos golpes em relação aos jogos e o ID Minecraft de cada item (`cobblemon:leftovers`). O **Pixelmon** é fechado; a wiki dele lista os 1025 Pokémon com Mega, Z, Dynamax e Tera, então ele usa os dados de todos os jogos. No modo casual, os dois aparecem no seletor de Jogo em "Mods do Minecraft"; a exportação do Cobblemon gera comandos `/pokegive` (propriedades de `PokemonProperties.kt`), e a do Pixelmon é o texto do Showdown, que o Editor de Pokémon dele importa. Só fatos (espécies, golpes, IDs) são usados, sem arte nem textos dos mods.

## Team Builder: link, aparelho e prévia

- O time fica no próprio endereço (`/teambuilder/<código>`): texto compacto comprimido com deflate-raw e codificado em base64url (`src/lib/team-code.ts`). Não há servidor nem banco.
- O último time também fica no `localStorage` do aparelho (`adibdex-teambuilder-last-v1`). Abrir `/teambuilder` sem código restaura esse time; "Recomeçar" apaga.
- Prévia para apps de conversa (Cloudflare Pages Functions, em `functions/`): `teambuilder/[code].js` troca título, descrição e imagem do HTML ("Veja meu time no AdibDex" + nomes); `teambuilder-card/[code].js` desenha um PNG 1200×630 com os seis espaços do time como Poké Balls inclinadas (3 × 2) (`src/lib/png.ts`, sem dependências) e guarda em cache para sempre, já que o código é o próprio time. `teambuilder/index.js` dá a `/teambuilder` título e descrição próprios.

## Extras: Nuzlocke Tracker e Calculadora de Captura

- `npm run data:extras` (`scripts/generate-extras-data.mjs`) gera `public/data/extras/nuzlocke.json` (lugares de cada jogo com os Pokémon encontrados lá, dos encontros da PokeAPI) e `catch.json` (taxa de captura, gênero, HP e Velocidade base, peso e tipos de cada espécie; quem evolui com Moon Stone). Usa a mesma revisão da PokeAPI do `catalog.json` e os IDs de `public/data/games/pokemon.json`, então rode depois de `data:teambuilder` quando o catálogo mudar.
- A run do Nuzlocke fica no endereço (`/extras/nuzlocke/<código>`), com o mesmo esquema de compressão dos times (`src/lib/team-code.ts`), e no `localStorage` (`adibdex-nuzlocke-last-v1`). Os sobreviventes viram um link do Team Builder só com espécies (o mesmo do Randomizer), que preenche natureza e golpes ao abrir.
- As fórmulas de captura ficam em `src/features/extras/catch.ts`, com testes em `extras.test.ts`. `functions/extras/[[path]].js` dá título, descrição e o guia de cada página antes do JavaScript.

## Formulário de feedback

- O botão "Enviar feedback" (rodapé e página Sobre) continua sendo um link `mailto:`, mas com JavaScript abre o formulário (`src/components/FeedbackDialog.tsx`): mensagem, e-mail opcional para resposta e até 3 prints (PNG, JPG, WebP ou GIF, até 5 MB cada). As regras ficam em `src/lib/feedback.ts`, usadas pelo formulário e pelo servidor.
- `functions/api/feedback.js` confere o formulário (mesma origem, honeypot contra robôs) e repassa para o Worker `adibdex-feedback-mailer` (`workers/feedback-mailer`) por um _service binding_ `FEEDBACK_MAILER`, porque Pages Functions não têm o binding de envio de e-mail. O Worker envia pelo Email Routing do domínio para o endereço do segredo `FEEDBACK_TO`, que precisa estar verificado em Email Routing > Destination addresses.
- Configuração (uma vez): na pasta `workers/feedback-mailer`, `npx wrangler deploy` e `npx wrangler secret put FEEDBACK_TO`; depois, em Pages > Settings > Bindings, criar o service binding `FEEDBACK_MAILER` → `adibdex-feedback-mailer` (Production) e publicar de novo. Sem o binding, o formulário avisa que o envio ainda não está disponível e oferece o e-mail.

## Limites e manutenção

- Cache de transporte: até 100 respostas tipadas/sem campos não utilizados, expiração em cinco minutos. Catálogo: uma resposta, uma hora. React Query mantém dados de tela separadamente, com coleta após inatividade.
- Persistência é opcional: exceções de storage e valores inválidos nunca devem derrubar a UI. O tema usa localStorage; cada catálogo usa um único registro versionado em sessionStorage.
- Descrições dependem dos idiomas disponibilizados pela PokeAPI. A ausência real de texto é diferente de erro de rede.
- A linha evolutiva conserva os vínculos pai/filho e todos os conjuntos alternativos de condições retornados pela API (incluindo valores zero). `features/evolution/tree.ts` detecta divisões pelos vínculos entre espécies, sem uma lista manual de exceções. Linhas simples usam estágios; divisões usam uma árvore compacta que mantém as continuações de cada ramo juntas (Eevee, Wurmple, divisões tardias etc.). Mega/Primal e Gigantamax aparecem somente quando seu `baseId` corresponde ao `speciesId` do Pokémon aberto: Pikachu Gigantamax não aparece no Pichu nem no Raichu. A seleção de equivalentes regionais continua baseada nas variedades da espécie; não é um simulador das regras de cada jogo. Condições ausentes na API não são inventadas.
- Testes automatizados validam busca por habilidade e ataque aprendido, persistência, navegação, condições alternativas, ramos, ausência de overflow no celular e o changelog. Imagens/serviços externos são simulados nos E2E; a disponibilidade real dos sprites e regras específicas dos jogos ainda depende das fontes externas.

### Preparação para uma geração futura

A inclusão de uma nova geração é uma atualização manual e depende de dados oficiais completos na PokeAPI. O valor `NATIONAL_POKEDEX_SIZE` em `src/lib/pokemon/constants.ts` controla os limites do catálogo, da navegação e de sua geração. O gerador ignora espécies ainda não incorporadas a esse limite; atualizar os dados por si só não publica Pokémon de uma geração não configurada.

Quando os dados estiverem disponíveis, confirme os IDs e intervalos oficiais, ajuste o tamanho nacional e acrescente a região em `GENERATIONS`. A Geração 10 já tem rota: `/generation/10/` mostra hoje a página "Em breve" de `UPCOMING_GENERATION` (só com o que foi anunciado: jogos, plataforma e ano); no lançamento, troque essa constante por uma entrada em `GENERATIONS` com o ID 10 e troque o card apagado "???" da tela inicial por um link normal. O ID 11 é de Hisui e não deve ser reutilizado. Meltan e Melmetal (#808–#809) ficam em Alola, a geração deles. Atualize os dados de apresentação, classificações e nomes de jogos quando disponíveis, gere e revise o catálogo a partir de uma revisão oficial consistente e rode os testes e o build. Confira o sitemap, as páginas individuais, a navegação e as imagens antes da publicação. Não se deve criar rota ou conteúdo antecipado com dados especulativos.
