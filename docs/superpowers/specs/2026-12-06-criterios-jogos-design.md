# Critérios dos jogos de adivinhação (Sudomon, Tic Poke Toe, Dailymon)

Data: 2026-12-06 · Pedido do Gabriel: "tornar mais parecido mecanicamente com o PokeDoku (nos critérios) e englobar todo o portfólio, incluindo formas regionais".

## Intenção

Os jogos de grade (Sudomon e Tic Poke Toe) devem funcionar como um jogo de grade de categorias do gênero: critérios de tipo, região, estágio, categoria especial **e de evolução**, e qualquer forma conhecida do Pokémon pode ser resposta, inclusive Megas e Gigantamax. O Dailymon passa a sortear e aceitar formas regionais e ganha pistas no mesmo estilo das categorias.

Só a mecânica é emprestada: nomes, visual e textos continuam da AdibDex. Nada de marca ou conteúdo do PokeDoku.

## Objetivos

1. Todo o portfólio como resposta nas grades: 1.025 espécies, 58 formas regionais, 99 Megas/Primais e 34 Gigantamax (1.216 entradas).
2. Novos critérios de evolução nas grades.
3. Corrigir o bug de evolução das formas regionais.
4. Dailymon com formas regionais e pistas novas.
5. Ninguém perde o progresso salvo do dia.

## Não objetivos

- Não mudar visual, nomes dos jogos, modos (normal/difícil) nem a pontuação de raridade.
- Megas e Gigantamax **não** são sorteados como resposta do Dailymon (seria injusto num jogo de pistas). Formas regionais sim.
- Outras formas alternativas (Rotom Lavagem, Oricorio etc.) ficam de fora: o catálogo não as tem.

## Decisões do Gabriel

- Megas e Gigantamax valem como respostas próprias (2026-12-06).
- Primal não é Mega: Primal Kyogre e Primal Groudon nunca contam no critério "Mega Evolução" (2026-12-06).
- Os blocos de condição da grade precisam ser mais claros (2026-12-06): ver "Blocos de condição".

## Desenho

### Dados (`scripts/generate-teambuilder-data.mjs` → `public/data/games/pokemon.json`)

- Megas/Primais e Gigantamax viram entradas `GameMon` completas, com flags `mega-form`, `primal-form` ou `gmax-form`, e com tipos, habilidade, altura, peso e atributos próprios. Herdam do Pokémon base: região, geração, cor, estágio, evolução e flags (lendário, inicial…). Fama = fama do base menos um desconto (como as formas regionais).
- O campo `megas` continua existindo para o Mestre Pokémon (sem mudança lá).
- Campo novo `evolvedBy`: como a entrada chegou a esse estágio — `level`, `stone`, `trade`, `friendship`, `item` (item segurado ou outro item que não pedra), `other`, ou `null` (básico). Fonte: `pokemon_evolution.csv` da PokeAPI.
- Campo novo `branched`: a família tem evolução ramificada (Eevee, Oddish, Slowpoke…).
- **Correção do bug:** evoluções que só a forma regional tem (Sirfetch'd, Mr. Rime, Cursola, Obstagoon, Perrserker, Runerigus, Overqwil, Sneasler, Clodsire) passam a contar só para a forma regional. Assim Farfetch'd, Mr. Mime, Corsola, Qwilfish e Linoone normais ficam corretos.

### Critérios das grades (`src/features/games/sudomon.ts`)

Mantidos com o mesmo id (as grades salvas continuam abrindo): tipos, regiões, estágios, lendário, mítico, inicial, forma regional, tipo único, dois tipos e todos os do modo difícil.

Mudam de significado (alinhados ao gênero):

- `mega` → "Mega Evolução": a resposta é a própria Mega (Mega Charizard X), não mais "tem uma Mega".
- `gmax` → "Gigantamax": a resposta é a forma Gigantamax.

Novos (modo normal):

- "Evoluiu por pedra", "Evoluiu por troca", "Evoluiu por amizade" (kind `evolution`).
- "Não totalmente evoluído" (kind `stage`).

Novos (modo difícil):

- "Evoluiu com item" (item segurado ou outro que não pedra).
- "Evolução ramificada".
- Primal não conta como Mega. Fica sem critério próprio, mas Primal Kyogre vale nas outras casas (tipo, região, lendário…).

Regras:

- Cada entrada pode ser usada uma vez por grade; Charizard e Mega Charizard X são entradas diferentes.
- As faixas de quantidade de respostas por casa (`LIMITS`) continuam iguais; vou conferir num teste que todas as sementes de um ano geram grade.
- Raridade: Megas e Gigantamax têm obscuridade um pouco maior nos critérios de tipo quando o tipo muda na Mega (ex.: Mega Ampharos dragão).

### Blocos de condição (`ConditionBadge.tsx`, `games.css`)

Nos cabeçalhos da grade (Sudomon e Tic Poke Toe), cada condição vira um bloco do mesmo tamanho, que ocupa todo o espaço do cabeçalho, com três linhas:

1. **Legenda** pequena em maiúsculas dizendo o que a condição pergunta: TIPO, REGIÃO, EVOLUÇÃO, CATEGORIA, FORMA, TIPOS, ATRIBUTOS, PESO, ALTURA, COR, HABILIDADE.
2. Ícone (como hoje).
3. **Valor** sem repetir a legenda: "Azul" (não "Cor: Azul"), "Regional", "Mega Evolução", "600 ou mais", "100 kg ou mais", "2 m ou mais".

Além disso, cada critério ganha uma frase completa (`description`), mostrada como dica ao passar o mouse e no painel da casa escolhida, por exemplo "Pokémon do tipo Planta" × "Mega Evolução de algum Pokémon". As pílulas pequenas fora da grade (painel da casa, Pokrillion) continuam como estão.

### Dailymon (`src/features/games/whos-that.ts`, `DailymonPage.tsx`)

- Sorteio e busca: espécies + formas regionais. Na Pokédex regional, a forma conta na região dela (Raichu de Alola em Alola).
- Colunas: Tipo 1, Tipo 2, Região, Estágio, **Evolução** (como chegou: nível, pedra, troca…; certo/errado), **Categoria** (lendário, mítico, inicial, ultracriatura, paradoxo, bebê, fóssil, pseudolendário ou comum; certo/errado), Altura, Peso. Sai o Nº, que não funciona para formas regionais (repetem o número da espécie).
- O "Quem é esse Pokémon?" (silhueta) não muda.

### Progresso salvo

- Grades: o Sudomon salva os ids dos critérios; os ids antigos continuam existindo, então a grade salva de hoje reabre igual.
- Dailymon: as chaves `quem-e:{dia}:dados:{escopo}` continuam. Se já existe uma rodada salva para o dia, ela é retomada mesmo que o sorteio novo escolha outro Pokémon (`restoreRound`); só quem ainda não jogou no dia do deploy recebe o sorteio novo. Isso substitui a ideia da data de corte, que exigiria fixar a data do deploy.

### Textos

Guias dos jogos (`src/lib/guides.ts`) e ajuda das páginas atualizados em português e inglês. Novidade registrada na entrada atual (0.9.9) do `CHANGELOG` (`src/lib/version.ts`), sem mudar a versão.

## Abordagens consideradas

1. **Formas como entradas próprias nos dados (escolhida).** Cada Mega/Gigantamax é um `GameMon` com seus tipos; os critérios continuam sendo funções simples sobre a entrada. É o que o gênero faz e reaproveita o código de grade.
2. Megas aceitas como "variante" do Pokémon base na hora de validar (sem entrada própria). Menos dados, mas a validação fica cheia de exceções e a Mega não teria tipos próprios na casa.
3. Gerar as formas só no navegador a partir do `catalog.json`. Evita mexer no gerador, mas obriga a baixar o catálogo inteiro (bem maior) para jogar.

## Riscos

- Algumas Megas novas (Pokémon Legends: Z-A) podem não ter sprite no repositório de sprites da PokeAPI; o componente de imagem indisponível já cobre isso.
- Regenerar `pokemon.json` exige clonar a PokeAPI e o Showdown; se o ambiente não alcançar, gero só a parte dos jogos a partir dos CSVs.

## Para quem implementar decidir

- Valor exato do desconto de fama das Megas/Gigantamax e da obscuridade dos critérios novos.
- Rótulos curtos (`short`) dos critérios novos.
