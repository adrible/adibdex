# Comparar Pokémon — desenho curto

**Pedido (Gabriel, 10/12/2026):** comparar Pokémon sem criar uma página inteira para isso.

## Abordagens consideradas

1. **Modo Comparar nas listas (escolhida).** Botão "Comparar" na barra das listas da Pokédex
   (Nacional, gerações, Megas, Gigantamax, formas regionais — todas usam `CatalogBrowser`).
   Ligado, tocar no card marca o Pokémon em vez de abrir a ficha; uma barra vermelha embaixo
   mostra os escolhidos e abre uma janela de baixo para cima.
2. "Comparar com…" na ficha: barras de stats duplas. Mais simples, mas só 2 Pokémon e só stats.
3. As duas. Descartada por agora; o atalho na ficha pode vir depois.

## Decisões

- Até **4** Pokémon; com 4 escolhidos, os outros cards ficam apagados e não podem ser marcados
  (Gabriel). Tocar num escolhido na barra tira ele.
- Janela no estilo da Pokédex (tela azul quadriculada, cabeçalho vermelho, bordas e botões das
  listas), modo noturno só na tela.
- Conteúdo: cartão de cada Pokémon com cor própria (vermelho, azul, verde, roxo), gráfico em
  hexágono dos 6 stats na mesma escala, tabela com o maior de cada linha em destaque, "Confronto
  de tipos" (quem acerta quem com ×2 ou mais usando os próprios tipos), altura, peso, habilidades
  e fraquezas.
- Sprites em pixel (como nos grids), shiny quando a lista está em shiny.
- Dados do `catalog.json` já baixado, sem requisição nova. A seleção fica no `sessionStorage` e
  vale entre listas durante a visita. Desligar o modo limpa a seleção.
- Textos cabem nas caixas no celular e no computador, em português e inglês (e2e `text-fit`).
