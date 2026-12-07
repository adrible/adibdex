# AdibDex — instruções para o Claude

Pokédex web do Gabriel (adibdex.com). Frontend estático em React 18 + TypeScript + Vite, hospedado no Cloudflare Pages (as rotas em `functions/` são Pages Functions para prévias de link do Team Builder e dos Jogos). Sem servidor próprio, banco de dados ou login. O README e `docs/architecture.md` explicam a arquitetura em detalhe.

## Como trabalhar neste repositório

- **Idioma:** converse e escreva commits, PRs e textos em português do Brasil. Toda mudança visível ao usuário precisa de texto em português e inglês (o site abre no idioma do navegador).
- **Siglas:** na primeira vez, escreva o nome completo com a sigla entre parênteses; depois pode usar só a sigla.
- **Poucos commits:** agrupe o trabalho no menor número de commits possível (de preferência um por PR). Trabalhe num branch e abra PR; não faça push direto no `main`.
- **Versão:** não mude a versão por conta própria (`package.json` e `src/lib/version.ts`). O Gabriel avisa quando avançar, e só em mudanças grandes. A versão atual é a **0.9.9** (atualização dos Jogos); a próxima será a **1.0**. Novidades de uma versão em andamento entram na entrada já existente do `CHANGELOG` em `src/lib/version.ts`, em português (`changes`) e inglês (`changesEn`).
- **Prévia do link:** ao compartilhar o adibdex.com, a prévia (WhatsApp, Discord, X…) mostra a última novidade grande, nunca correções. Quando sair uma funcionalidade grande, atualize `LINK_PREVIEW` em `src/lib/link-preview.ts` (com um nome de imagem novo) e gere a imagem com `npm run preview:image`. O título e a descrição de busca do Google não mudam.
- **Antes de abrir PR**, rode o mesmo que o CI (`.github/workflows/ci.yml`):

  ```sh
  npm run typecheck && npm run lint && npm run format:check && npm run test:coverage && npm run build
  npm run test:e2e   # Playwright, depois do build
  ```

  Node 24.18.0 (`.nvmrc`). Formatação com Prettier (aspas simples, largura 100).

## Decisões de design

- O site precisa ser consistente e uniforme. Estilo de botão preferido: o das listas da Pokédex (azul-claro com borda vermelha), também usado no Team Builder e nos Jogos.
- **Sprites coesos:** nas grades, o sprite leve em pixel; dentro da ficha, a arte oficial. Não misturar estilos, nem shiny e normal em estilos diferentes.
- **Modo noturno:** a carcaça vermelha da Pokédex não escurece; só a tela entra no modo escuro.
- A tela inicial não deve ser repetitiva (nada de dois botões levando ao mesmo lugar). Layout atual: busca no topo, faixas do Team Builder e dos Jogos, e "Navegue pela Pokédex" com as regiões.
- **Sem login:** a Pokédex precisa de acesso rápido. Times e progresso ficam no link e no aparelho.
- Páginas separadas de ataques e habilidades não combinam com o site; a busca já cobre isso.

## Dados e licenças

- **PokeAPI** (CSVs, `scripts/generate-catalog.mjs` → `public/data/catalog.json`): nomes, sprites, espécies, evoluções, textos.
- **Pokémon Showdown** (MIT, `scripts/generate-teambuilder-data.mjs`): regras, legalidade e balanceamento do Pokémon Champions. Quando divergir da PokeAPI, vale o Showdown.
- **Estatísticas de uso do Smogon** (agregadas, baixadas no GitHub Actions — o ambiente do Claude pode não alcançar smogon.com).
- **Nunca** copiar análises ou sets escritos do Smogon (têm copyright).

## Contexto

- Em nov/2026 o site foi recusado no Google AdSense por "conteúdo de baixo valor"; por isso o foco é acrescentar funcionalidades próprias (Team Builder, Jogos).
- `docs/ideias-futuras.md`: o que já foi feito e o que está planejado.
- `docs/teambuilder-pesquisa.md`: pesquisa de dados e mecânicas do Team Builder (Champions, formatos, cruzamento de IDs, pipeline).
