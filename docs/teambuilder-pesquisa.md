# Team Builder: pesquisa de dados (PokeAPI × Pokémon Showdown)

Pesquisa feita em 29/11/2026. Base: Pokémon Showdown (PS) no commit `118e8f7` (28/11/2026) e PokeAPI no commit `de6760b` (23/11/2026).

## 1. Quem fornece o quê

- **PokeAPI** (CSVs, já usados no `generate-catalog.mjs`): nomes em português, sprites e artes, espécies, evoluções, textos. Dados livres; os sprites seguem a regra atual do site.
- **PS `data/mods/champions`** (MIT): fonte da verdade do Pokémon Champions: quem é legal, golpes por Pokémon, golpes rebalanceados, itens, habilidades e fórmula de status.
- **PS `data/typechart.ts`, `moves.ts`, `pokedex.ts`** (MIT): tabela de tipos, flags e alvos dos golpes (spread, prioridade, contato, som…), formas.
- **Smogon usage stats** (`/stats/AAAA-MM/chaos/`): o que o ladder usa (uso, golpes, itens, parceiros, spreads, ameaças). Agregados públicos; dá para usar, citando a fonte.
- **Análises e sets do Smogon** (texto): **não usar**, têm copyright e exigem permissão.

Conclusão: o PS manda nas regras e no balanceamento do Champions. A PokeAPI manda no que o usuário vê (nome, imagem, texto). O usage stats dá o "metagame".

## 2. Mecânicas do Champions confirmadas no código do PS

- Nível fixo 50 (`Adjust Level = 50`), sem IVs (sempre 31), Stat Points (SP) no lugar de EVs: 66 no total, no máximo 32 por status.
- Fórmula no nível 50 (`mods/champions/scripts.ts`):
  - HP = base + SP + 75
  - Outros = (base + SP + 20) × natureza (Stat Alignment: 1,1 / 1,0 / 0,9, com truncamento)
- PP: todo golpe com mais de 20 PP vira 20.
- 25 golpes com poder alterado (ex.: Anchor Shot, Apple Acid, Bone Rush, Psyshield Bash, Triple Dive) e vários golpes e itens marcados como "Past" (não existem no jogo).
- Habilidades novas das Megas Z e afins: Mega Sol, Dragonize, Piercing Drill, Spicy Spray, Eelevate, Fire Mane, Aura Guard. A PokeAPI já tem os nomes delas.
- Formatos no PS:
  - VGC 2026 Reg M-C (duplas, Flat Rules: Species Clause, Item Clause = 1, sem Míticos e Lendários restritos, Open Team Sheets). Leva 6, escolhe 4.
  - BSS Reg M-C (simples, leva 6, escolhe 3).
  - Champions OU e UU (simples com banlist própria).
- Pokémon legais no mod `champions`: 341 entradas, sendo 258 formas normais (inclui formas regionais) e 83 Megas.

## 3. O que a PokeAPI tem (e o que falta) do Champions

- Tem: version group `champions` (id 32) com 19.810 golpes aprendíveis para 319 Pokémon (método "train").
- Falta: Pokédex do Champions incompleta (18 entradas); poderes e PP rebalanceados; regras de formato e banlist.
- Decisão: legalidade e golpes vêm do PS. A PokeAPI serve como conferência (diferenças viram aviso no script de build).

## 4. Cruzamento de IDs

- PS usa ids sem separador (`charizardmegax`); a PokeAPI usa hífen (`charizard-mega-x`).
- Regra: tirar tudo que não é letra ou número do identificador da PokeAPI e comparar. 321 dos 341 legais casam direto (94%).
- As 20 exceções são formas padrão que a PokeAPI nomeia e o PS não (ex.: `aegislash` → `aegislash-shield`, `basculegion` → `basculegion-male`, `taurospaldeacombat` → `tauros-paldea-combat-breed`, `mimikyu` → `mimikyu-disguised`, `meowsticmmega`).
- Resolver com uma regra extra (cair na forma padrão da espécie) e uma tabela pequena de apelidos. O build falha se aparecer um id sem par.
- Golpes, itens e habilidades seguem a mesma normalização (`knock-off` → `knockoff`).

## 5. Usage stats (formato "chaos")

- Arquivos em `smogon.com/stats/AAAA-MM/chaos/`: `gen9championsvgc2026regmc-{0,1500,1630,1760}.json`, `...regmcbo3-*`, `gen9championsbssregmc-*`, `gen9championsou-*`, `gen9championsuu-*`.
- O número é o corte de rating; 1760 é o mais "alto nível", 1500 tem mais amostra.
- Por Pokémon: `usage`, `Raw count`, `Abilities`, `Items`, `Moves`, `Spreads` (natureza + SP), `Teammates`, `Checks and Counters`.
- Baixados no build (GitHub Actions, `teambuilder-data.yml`), cortados para o top N de cada campo.

## 6. Análises

### Casual (PokeAPI + tabela de tipos)

- Fraquezas e resistências do time; cobertura ofensiva; sugestão de parceiro filtrada pela região ou jogo.

### Competitivo (Champions)

- Papéis em duplas detectados pelos golpes e habilidades: Fake Out, Tailwind / Trick Room, Follow Me / Rage Powder, Intimidate, ataques em área, prioridade, clima e terreno, proteção.
- Velocidade com a fórmula da seção 2 (0 e 32 SP, com e sem natureza, Tailwind e Trick Room), comparada com as ameaças mais usadas.
- Sinergia (`Teammates`), ameaças, sugestão de set (dados agregados) e validação (Species Clause, Item Clause, uma Mega por batalha, golpe legal).

## 7. Pipeline

1. `scripts/generate-teambuilder-data.mjs`: clone esparso do PS num commit fixo, extrai o mod `champions`, cruza com os CSVs da PokeAPI, baixa o chaos do mês e escreve `public/data/teambuilder/`.
2. Arquivos por formato, carregados só no Team Builder.
3. Rodar na troca de regulation e uma vez por mês.
4. O time vai no próprio link (base64url compacto, índices em vez de nomes), sem servidor.

## 8. Riscos

- Troca de regulation pode mudar Pokémon e regras; por isso tudo vem do PS e nada fica fixo no código.
- Dados de uso de um mês novo podem ter pouca amostra; mostrar data e tamanho da amostra.
- O PS às vezes adianta ou corrige dados; fixar o commit e conferir com a PokeAPI.

## 9. Status (29/11/2026)

- PR #56: gera `champions.json` com 415 KB (57 KB com gzip): 341 Pokémon, 80 Megas, 510 golpes e 166 itens.
- Estatísticas de outubro/2026: VGC com 1,65 milhão de batalhas (mais usados: Sneasler, Rillaboom, Incineroar, Kingambit, Charizard Mega Y); BSS com 87,8 mil.
- 33 Pokémon têm golpes diferentes entre Showdown e PokeAPI (quase sempre 1 a mais no Showdown). Vale o Showdown.
- 13 formas usam o sprite da espécie base por não estarem no catálogo (formas de Rotom e Gourgeist, Lycanroc Dusk e Midnight, Floette Eternal, Indeedee fêmea, Basculegion fêmea).
