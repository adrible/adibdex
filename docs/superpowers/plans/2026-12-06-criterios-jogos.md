# Critérios dos jogos de adivinhação — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** grades com todo o portfólio (Megas, Primais, Gigantamax como respostas), critérios de evolução, blocos de condição claros e Dailymon com formas regionais.

**Architecture:** o gerador grava em `public/data/games/pokemon.json` um campo `forms` (Megas, Primais e Gigantamax como `GameMon` completos) no lugar de `megas`, mais `evolvedBy` e `branched` em cada entrada. `indexGames` monta `grid` (espécies + regionais + formas), `megaForms` (Mestre Pokémon, sem mudança de comportamento) e `species`. Os critérios continuam funções sobre `GameMon`.

**Tech Stack:** Node (gerador), React 18 + TypeScript, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-criterios-jogos-design.md`

## Global Constraints

- Textos visíveis em português e inglês (`localized`).
- Ids dos critérios existentes não mudam; chaves salvas `sudomon:{dia}:{modo}` e `quem-e:{dia}:dados:{escopo}` não mudam.
- Primal nunca conta em "Mega Evolução".
- Versão não muda; novidade entra na entrada existente do `CHANGELOG` em `src/lib/version.ts`.
- Prettier (aspas simples, largura 100); um commit no PR.

## Review Focus

- Grade salva hoje com o critério `mega` reabre e valida Megas (ids iguais, semântica nova).
- Dailymon salvo hoje reabre igual, mesmo com o sorteio novo.
- Mestre Pokémon continua oferecendo Megas e Primais com a raridade de antes.
- Pokrillion continua achando perguntas para todas as sementes (pool `pokemon`, sem formas, e sem o critério de Mega/Gigantamax).
- Busca acha "mega charizard x", "charizard gigantamax" e "raichu de alola".

---

### Task 1: dados

**Files:** `scripts/generate-teambuilder-data.mjs`, `public/data/games/pokemon.json`, `src/features/games/data.ts`, `src/features/games/career.ts` (se preciso), `src/features/games/games.test.ts`

- [x] Ler `pokemon_evolution`, `items`, `pokemon_forms` da PokeAPI; ignorar `legends-arceus` e `legends-za`.
- [x] `evolvedBy: ('level'|'stone'|'trade'|'friendship'|'item'|'other')[]` por entrada (base ou regional, por `evolved_pokemon_form_id`/`required_pokemon_form_id`); `branched: boolean` pela família.
- [x] Evoluções que exigem forma regional deixam de contar para a forma base (`final`, `evolves`); formas regionais calculam `final` pelos filhos que exigem aquela forma.
- [x] `forms`: Megas (`mega-form`), Primais (`mega-form` + `primal`), Gigantamax (`gmax-form`), herdando região, geração, cor, estágio, evolução e flags do base; fama = base − 10 (Mega), − 5 (Primal), − 15 (Gigantamax).
- [x] `indexGames` → `grid`, `megaForms`, `species`; `monName` para Gigantamax.
- [x] Testes: Farfetch'd não evolui, Sirfetch'd evoluiu de forma regional, Raichu evoluiu por pedra, Alakazam por troca, Espeon por amizade, Eevee ramificado, Primal Kyogre não tem `mega` no critério.

### Task 2: critérios e blocos

**Files:** `src/features/games/sudomon.ts`, `src/components/games/ConditionBadge.tsx`, `src/pages/games.css`, `SudomonPage.tsx`, `VelhaPage.tsx`, `pokrillion.ts`, testes

- [x] `Condition.description` (PT/EN); critérios novos `evo:stone`, `evo:trade`, `evo:friendship`, `stage:nfe` (normal), `evo:item`, `evo:branched` (difícil); `mega` e `gmax` testam a forma.
- [x] `buildPuzzle` e as páginas usam `data.grid`; Pokrillion exclui `mega`/`gmax`.
- [x] Blocos: legenda + ícone + valor; dica (`title`) e frase completa no painel da casa.
- [x] Teste: 400 sementes por modo geram grade; nenhuma casa com Primal em "Mega Evolução".

### Task 3: Dailymon

**Files:** `whos-that.ts`, `useWhoRound.ts`, `DailymonPage.tsx`, testes

- [x] `restoreRound`: rodada salva do dia é retomada mesmo se o sorteio mudar.
- [x] Pool novo: `species` + regionais (na região da forma); colunas Tipo 1, Tipo 2, Região, Estágio, Evolução, Categoria, Altura, Peso.
- [x] Teste: `restoreRound` mantém a rodada salva.

### Task 4: textos e verificação

- [x] Guias (`src/lib/guides.ts`), textos das páginas e `CHANGELOG`.
- [x] `npm run typecheck && npm run lint && npm run format:check && npm run test:coverage && npm run build && npm run test:e2e`.
