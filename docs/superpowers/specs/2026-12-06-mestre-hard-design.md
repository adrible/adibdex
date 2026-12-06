# Mestre Pokémon: modo Hard (6v6), IA de tipos e final contra Arceus

Data: 2026-12-06 · Pedido do Gabriel no projeto (thread "Criar modo Madness no Mestre Pokémon").

## Por quê

O Gabriel quer o Mestre Pokémon mais desafiador e mais marcante: batalhas em que os tipos
pesam de verdade dos dois lados, um modo em que todo treinador vem com time completo e um final
secreto à altura do Red no Monte Prateado. É conteúdo próprio do site (ver o contexto do AdSense
no `CLAUDE.md`), então a qualidade da cutscene importa tanto quanto a regra.

## Metas

1. **IA de tipos** (Normal e Hard): o treinador escolhe qual Pokémon mandar contra o seu
   Pokémon atual, em vez de seguir a ordem fixa do time; o seu time deixa de gastar o único
   counter de uma ameaça que ainda vem.
2. **Seletor Normal / Hard** no início do jogo. No Hard, **todas as regiões** viram 6v6: todo
   líder, membro da Elite e campeão tem 6 Pokémon.
3. **Magnara no Hard** segue o mesmo caminho de hoje (18 ginásios, Liga das Lendas, Blue, Red no
   Monte Prateado) e, depois de vencer o Red, abre uma **nova cutscene** e uma **batalha em dupla:
   você + Red contra Arceus**.

## Não metas

- Não muda a versão (fica 0.9.9; as novidades entram na entrada existente do `CHANGELOG`).
- Não muda o draft (3 opções por rodada, raridades, shinies).
- Não cria rota pública para o Arceus: como o Monte Prateado, só se chega pelo botão após o Red.

## Anti-metas

- O Normal ficar bem mais difícil por causa da IA: ele deve continuar com taxas de vitória
  próximas das de hoje (cerca de 20% de bons drafts viram Mestre; em Magnara ~5% vencem o Blue e
  ~1/3 desses o Red).
- Arceus vencível com frequência: deve ser raro, no espírito do Red.
- A vitória contra Arceus ser "do Red": você perde quando os seus 6 caem, mesmo que o Red ainda
  tenha Pokémon.
- Times inventados fora do estilo do treinador.

## Decisões do Gabriel

- Seletor Normal/Hard com todas as regiões 6v6 no Hard (escolheu no card).
- Final: **você e Red juntos contra Arceus** (corrigido por ele).
- Liberação aos poucos no Hard, Magnara com cadeado, senha universal simples.
- Documento aprovado em 2026-12-06.
- Times de 6: **times das revanches** dos jogos. Para treinadores sem time de 6 conhecido
  (ou com 5), vale a regra de completar descrita em "Times de 6" abaixo.

## Abordagens consideradas

**Times de 6**

- A) Completar automaticamente com Pokémon do tipo do líder. Rápido e testável, menos autêntico.
- **B) Times das revanches (escolhido pelo Gabriel).** Mais fiel. Fonte principal: o Pokémon World
  Tournament (PWT) de Black 2/White 2, onde os líderes e campeões de Kanto a Unova têm 6;
  depois revanches de HeartGold/SoulSilver, Emerald/ORAS, Platinum, e os maiores times de
  Kalos, Alola, Galar e Paldea.

**Batalha final**

- A) Arceus do lado do Red contra você (descartado: o Gabriel quer Red como aliado).
- **B) Você + Red contra Arceus chefão (escolhido).**

**IA de tipos**

- A) Só o treinador escolhe o contra-ataque. Mais difícil, sem reajuste do seu lado.
- **B) Os dois lados escolhem com olhar à frente, e a força é recalibrada por simulação (escolha
  do Claude).** Mantém o Normal equilibrado e deixa o Hard mais duro de forma controlada.

## Como funciona

### IA de tipos (`src/features/games/career.ts`)

- O treinador escolhe, entre os Pokémon que ainda tem, o de melhor `ratio` contra o seu
  Pokémon em campo (mesma conta de hoje: BST, HP e multiplicador de tipo), com um pouco de
  sorte para não ser 100% previsível. O ás (último do time dos jogos) fica por último, como nos
  jogos.
- O seu time escolhe pelo melhor `ratio` como hoje, mas desconta quem é o único com vantagem
  contra um Pokémon ainda não visto do oponente (guarda o counter).
- `strength` e `REGION_TUNING` são recalibrados por simulação (teste que roda milhares de
  jornadas sorteadas) para o Normal voltar às taxas atuais.
- Continua determinístico pela semente (desafio do dia igual para todos).

### Modo Hard

- Seletor Normal/Hard acima dos cards de região, no estilo de botão das listas da Pokédex.
- `Run` ganha `mode: 'normal' | 'hard'`; semente e chave do desafio do dia incluem o modo
  (`mestre:{dia}:{região}:hard`), para o Hard ter desafio do dia separado. Jogos salvos sem
  `mode` contam como Normal.
- No Hard: times de 6 (`HARD_LEAGUES` em `career-data.ts`, mesma forma de `LEAGUES`, mais a
  rotação de Magnara com 6), **sem trocas de opção** em todas as regiões, força própria
  calibrada (meta: perto de 5% de bons drafts viram Mestre; números finais vêm da simulação).
- **Liberação aos poucos (pedido do Gabriel):** no Hard, as regiões abrem uma de cada vez, na
  ordem de Kanto a Paldea. Só Kanto começa aberta; virar Mestre numa região no Hard (desafio do
  dia ou jogo livre) libera a próxima. Magnara no Hard fica com cadeado até as 9 regiões serem
  zeradas no Hard. O progresso fica salvo no aparelho (`localStorage`, chave própria), como o
  resto do site, sem login. Cards bloqueados mostram o cadeado e o que falta ("Zere Johto no
  Hard"). O Normal continua todo aberto.
- **Senha de progresso (pedido do Gabriel: um código universal simples):** cada região do Hard
  tem uma senha fixa, igual para todo mundo, mostrada quando ela é liberada: o nome de um
  Pokémon pouco óbvio dela (Johto `DUNSPARCE`, Hoenn `SPINDA`, Sinnoh `BRONZONG`, Unova `STUNFISK`, Kalos `KLEFKI`, Alola `PYUKUMUKU`, Galar `FALINKS`, Paldea `TINKATON`, Magnara `SMEARGLE`). Um campo
  "Tenho uma senha" no Hard aceita a senha (sem diferenciar maiúsculas) e libera aquela região
  e todas as anteriores. Serve para recuperar o progresso em outro aparelho ou depois de limpar
  o navegador; o repositório é público, então as senhas não são segredo, e tudo bem num jogo
  solo.
- O card de Magnara hoje diz "HARD MODE"; passa a dizer "18 ginásios · Liga das Lendas",
  para não confundir com o novo seletor.
- Compartilhar e ficha de treinador mostram "Hard" quando for o caso.

### Times de 6

- Fonte por treinador anotada no código (jogo de onde veio o time), como nos times atuais.
- Treinador sem time de 6 (aprovado com o documento): maior time que ele já usou, completado
  com Pokémon finais do tipo dele e da mesma região, sempre os mesmos.

### Final contra Arceus (`MtSilverPage.tsx` ou página irmã)

- Só no Hard em Magnara, depois de vencer o Red. O resultado do Red no Hard abre um botão
  ("A montanha treme…") que leva à cutscene; o resultado do Arceus fica salvo por semente,
  como o do Red (não dá para tentar de novo na mesma jornada).
- **Cutscene** (mesmo nível da do Red, tocando sozinha e pulável com um toque): a montanha
  treme, luz descendo do céu, a silhueta de Arceus surge, Red se vira e fica ao seu lado
  calado ("…" e um aceno), e "Arceus desafia vocês!". Tudo em CSS/animação, com o sprite
  oficial de Arceus; textos em português e inglês.
- **Batalha em dupla**: em campo, um Pokémon seu e um do Red (time do Red curado) contra
  Arceus sozinho, com barra de HP de chefão. A cada turno Arceus escolhe o tipo (placas) que
  mais machuca um dos dois e ataca; os seus dois Pokémon atacam Arceus. Quem cai é trocado
  pelo próximo daquele treinador. Vitória: barra do Arceus zerada. Derrota: seus 6 caídos.
- Simulação em `career.ts` (`simulateArceus`), determinística pela semente, calibrada para
  ser rara para um time que venceu o Red.
- Tela final com coroa/brilho próprio e compartilhar ("Venci o Arceus com o Red!").

## Testes

- Unitários (Vitest): IA escolhe o contra-ataque; determinismo pela semente; todo treinador
  do Hard tem 6 Pokémon válidos no catálogo e do tipo dele quando tem especialidade; taxas
  de vitória por simulação dentro de faixas (Normal perto de hoje, Hard bem abaixo);
  `simulateArceus` termina e respeita as regras de vitória/derrota.
- E2E (Playwright): seletor Hard aparece e inicia uma jornada; a página do Arceus redireciona
  sem viagem salva.

## Fica para quem constrói

- Números exatos de força e da IA (vindos da simulação).
- Detalhes visuais da cutscene e da arena dupla, seguindo o estilo do Monte Prateado.
- Ordem e texto exato dos quadros da batalha.
