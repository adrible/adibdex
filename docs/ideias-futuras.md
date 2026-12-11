# AdibDex — ideias para o futuro

Lista de ideias para planejar. Só o que estiver marcado como feito está no site.

## Team Builder (feito — PRs #57 a #68)

- **Dois modos no mesmo formato de time**: casual (Pokémon, habilidade, 4 ataques, jogo) e competitivo (acrescenta natureza, item e os campos de treino do jogo-alvo).
- **Alvo do competitivo**: Pokémon Champions (VGC e simples), com Stat Points.
- **Salvar sem servidor**: time salvo no próprio link e no aparelho; prévia do link com os Pokémon em Poké Balls inclinadas.
- **Recomendações**: fraquezas, cobertura, parceiros, golpes, itens, natureza e Stat Points; ataques de pré-evolução.
- **Fontes de dados**: PokeAPI, código do Pokémon Showdown (MIT) e estatísticas de uso do Smogon (agregadas). Não usar análises e sets escritos do Smogon.
- Ainda possível: IDs curtos (ex.: `/teambuilder/63528`), se o link ficar grande demais.

## Jogos diários (página /jogos)

Desafio diário sorteado pela data (meia-noite de Brasília), igual para todo mundo, sem servidor; progresso no aparelho; resultado compartilhável em texto.

**Raridade** (Sudomon e Pokrillion): não depende do que outras pessoas escolheram. 70% vem da fama do Pokémon (jogos em que aparece, geração, ícone, inicial, lendário/pseudo, uso no ladder; em percentil 0–100) e 30% de quão fácil é esquecer que ele cumpre a condição (tipo secundário, habilidade oculta, forma regional, peso, cor).

- [x] **Sudomon** (PR #69): grade 3 × 3 de condições, modos normal e difícil. 9 palpites.
- [x] **Pokrillion** (PR #69): seis perguntas com muitas respostas certas, uma chance cada; vale a raridade da resposta.
- [x] **Quem é esse Pokémon?** (PR #69): silhueta com zoom em 5 níveis; Nacional ou por região.
- [x] **Dailymon**: o antigo modo de pistas do Quem é esse Pokémon?, agora jogo próprio (tipos, região, estágio, altura, peso e número); Nacional ou por região.
- [x] **Tic Poke Toe**: jogo da velha numa grade do Sudomon, Vermelho contra Azul no mesmo aparelho.
  - [ ] 1 contra 1 online: precisa de tempo real (Worker com Durable Objects, configurado no painel da Cloudflare).
- [x] **Mestre Pokémon** (modo carreira): time montado com escolhas aleatórias, jornada pelos ginásios, Elite Four e campeão de cada região; mega região com 18 ginásios e a Liga das Lendas; Monte Prateado (PR #78).

## Tela inicial

- Busca no topo, faixas do Team Builder e dos Jogos diários e logo abaixo "Navegue pela Pokédex" com as regiões.

## Extras (página /extras)

Ferramentas para quem está jogando os jogos principais, com faixa própria na tela inicial abaixo do Randomizer.

- [x] **Nuzlocke Tracker** (`/extras/nuzlocke`): jogo de Red/Blue a Scarlet/Violet, um encontro por lugar (lugares e Pokémon de cada um vindos dos encontros da PokeAPI; Brilliant Diamond/Shining Pearl usam o mapa de Diamond/Pearl e Scarlet/Violet uma lista própria, sem Pokémon por lugar), status Vivo, Na Box, Derrotado e Escapou, apelidos e até 6 sobreviventes abertos no Team Builder no mesmo jogo. Salvo no link (`n1~jogo~lugar,id,status,apelido~…`) e no aparelho.
  - [ ] Geração 10 quando os jogos saírem; Kitakami e as DLCs de Sword/Shield.
- [x] **Calculadora de Captura** (`/extras/captura`): fórmula de cada geração (1, 2, 3–4, 5, 6–9, com captura crítica, bônus de nível baixo e penalidade de insígnias), cada Poké Ball do jogo numa linha, inclusive os bugs das bolas de Apricorn em Gold/Silver/Crystal. Let's Go e os Legends ficam de fora (captura diferente).
