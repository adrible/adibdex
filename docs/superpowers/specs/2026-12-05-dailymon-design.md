# Separar o Dailymon do "Quem é esse Pokémon?"

Desenho curto, aprovado pelo Gabriel em 05/12/2026.

## Intenção

Hoje o "Quem é esse Pokémon?" junta dois jogos numa página, com um seletor "Silhueta / Pistas".
O Gabriel quer que cada um tenha seu próprio card na página dos Jogos: a silhueta continua como
"Quem é esse Pokémon?" e o modo de pistas vira o **Dailymon**.

## Objetivos e não objetivos

- Dois jogos independentes, cada um com card, página, rota e prévia de link próprios.
- Ninguém perde a partida de hoje: o sorteio do dia e o progresso salvo continuam iguais.
- Não muda a mecânica de nenhum dos dois jogos.
- Não muda a versão (continua 0.9.9; a novidade entra no changelog existente).

## Abordagens consideradas

1. **Duas páginas reaproveitando a lógica atual (escolhida).** `whos-that.ts` continua com o
   sorteio e a comparação; cada página usa só o seu modo.
2. Reescrever o Dailymon do zero: retrabalho sem ganho.
3. Manter uma página com dois cards apontando para ela: contraria a regra de não ter dois
   caminhos para o mesmo lugar.

## Desenho

- `/jogos/quem-e-esse-pokemon`: só silhueta, sem seletor de modo; texto do card fala só da
  silhueta. Chave salva continua `quem-e:${dia}:silhueta:${escopo}`.
- `/jogos/dailymon`: modo de pistas (tipos, região, estágio, altura, peso, número), Nacional ou
  região, 8 palpites. Mantém a semente e a chave `quem-e:${dia}:dados:${escopo}`, para o
  Pokémon do dia e o progresso de hoje não mudarem.
- Card do Dailymon (decisões do Claude, aceitas): figurinha da Scope Lens (PokeAPI items),
  cor rosa, sprites de exemplo Eevee (133), Ditto (132) e Unown (201). Novo `GameId` `dailymon`.
- Atualizar: `GamesPage`, `meta.ts`, rotas em `App.tsx`, SEO (`seo.ts`, `seo-routes.mjs`,
  `sitemap.xml`), prévia em `functions/jogos/[[path]].js`, tela inicial, `site-info.ts`,
  e2e `games.spec.ts`, `docs/ideias-futuras.md` e o changelog 0.9.9 (pt e en).
- Texto compartilhado do Dailymon usa o nome "Dailymon".

## Fica a critério de quem implementa

Como dividir o componente atual (componentes compartilhados ou duas páginas) e o texto exato
dos cards, desde que em português e inglês.
