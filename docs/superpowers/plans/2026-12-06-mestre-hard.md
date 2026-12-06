# Mestre Pokémon Hard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Type-aware choices in Mestre Pokémon battles, a Normal/Hard selector where every trainer has 6 Pokémon and regions unlock one by one (with passwords), and a Hard-only finale in Magnara: you + Red against Arceus.

**Architecture:** All rules stay in `src/features/games/` (pure, seeded, unit tested); pages only render. Hard teams live in a new data file next to `career-data.ts`. The Arceus finale gets its own simulation function and its own hidden page beside Mt. Silver.

**Tech Stack:** React 18, TypeScript, Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-mestre-hard-design.md`

## Global Constraints

- Every user-visible text in Portuguese and English via `localized(pt, en)`.
- Version stays 0.9.9; news go in the existing 0.9.9 entry of `CHANGELOG` in `src/lib/version.ts` (`changes` and `changesEn`).
- Buttons in the Pokédex list style (`tb-button`); grids use pixel sprites, no mixed styles.
- Everything deterministic by seed (daily challenge identical for everyone).
- Saved games without `mode` are Normal.
- Commit messages in Portuguese; one commit per PR if possible. Before PR: `npm run typecheck && npm run lint && npm run format:check && npm run test:coverage && npm run build && npm run test:e2e`.

## Review Focus

- A Hard trainer id missing from `data.byId` (bad Pokédex number) must fail a test, never vanish silently from a battle.
- Old `localStorage` runs (`mestre:{day}:{region}`, `mestre:atual`, `SILVER_KEY` without `mode`) must keep loading as Normal.
- Password input with spaces, lowercase or accents (`" lugia "`) must work; an unknown password must show an error and unlock nothing.
- Opening the Arceus page directly without a won Hard Red trip must redirect to the game, like Mt. Silver does.
- The Normal mode win rates must stay near today's after the AI change (simulation test with bounds).

---

### Task 1: Type-aware choices in `battle()`

**Files:**

- Modify: `src/features/games/career.ts` (`battle`, `strength`, `REGION_TUNING`, `MASTER_STRENGTH`)
- Test: `src/features/games/games.test.ts` (block `Mestre Pokémon`)

**Interfaces:**

- Produces: `battle(team, trainer, stage, index, factor, byId, random)` unchanged signature; `export function pickFoe(foes: GameMon[], foesLeft: number[], mine: GameMon, random: () => number): number` (index into `foes`); `export function simulationRates(data: GamesIndex, region: CareerRegion, mode: Mode, runs: number): { master: number; champion: number }` (test helper, always picks strongest offer, as the existing tuning comment describes).

- [ ] Step 1: tests: `pickFoe` returns a Water foe against a Fire `mine` when the trainer has one (use real ids, e.g. Charizard 6 vs trainer [25, 9]); ace (last of team) is never picked while others remain; same seed → same `simulate` output.
- [ ] Step 2: run `npx vitest run src/features/games/games.test.ts`, expect FAIL.
- [ ] Step 3: implement. Foe choice: highest `ratio` against `mine` among remaining non-ace foes, with a random pick among those within 10% of the best. Player choice: today's best `ratio`, but a candidate's ratio is multiplied by 0.85 if it is the only remaining team member with `attack(m, foe) >= 2` against some unseen foe. Since the foe now reacts to the player's sender, order is: the foe already in the field stays; when a new foe enters, it is picked against the player's Pokémon that just won (or the player's best by BST at battle start).
- [ ] Step 4: add `simulationRates` and a test with bounds: Normal kanto `master` between 0.12 and 0.30 over 2000 runs; re-tune `strength` / `REGION_TUNING` until it passes for every region (Magnara: champion 0.03–0.08).
- [ ] Step 5: run tests, expect PASS.

### Task 2: Hard teams data

**Files:**

- Create: `src/features/games/career-hard.ts`
- Test: `src/features/games/games.test.ts`

**Interfaces:**

- Consumes: `League`, `Trainer`, `LEAGUES`, `MAGNARA_ROTATION` from `career-data.ts`.
- Produces: `export const HARD_TEAMS: Record<string, number[]>` keyed by `` `${region}:${trainer.name}` `` (rotation leaders keyed `nacional:${name}`); `export function hardTeam(region: CareerRegion, trainer: Trainer, data: GamesIndex): number[]` → 6 ids (hand team if present, else filled); `export function hardLeague(region: CareerRegion, seed: string, data: GamesIndex): League`.

- [ ] Step 1: tests: every trainer of every Hard league (including all rotation leaders) has exactly 6 ids, all in `data.byId`; for typed trainers, each filled Pokémon has `trainer.type`; `hardTeam` is identical across calls; ace from the Normal team stays last.
- [ ] Step 2: run, expect FAIL.
- [ ] Step 3: fill rule: keep the hand team (or Normal team), append fully evolved, non-legendary, non-Mega species of `trainer.type` from the trainer's region (`nacional`: any region), not already in the team, chosen with `seededRandom(`hard:${region}:${name}`)`, then move the original ace last. Champions without a type fill from their own team's types.
- [ ] Step 4: hand teams in `HARD_TEAMS`, source comment per line: Black 2/White 2 PWT (World Leaders, Champions tournaments: serebii.net/black2white2/pwt/) for Kanto–Unova leaders and champions; HeartGold/SoulSilver rematches, Emerald/ORAS rematches, Platinum rematches where PWT lacks them; Kalos–Paldea: largest team in the games (Champion Cup / Gym rematches). Leaders with fewer than 6 use the fill rule.
- [ ] Step 5: run, expect PASS.

### Task 3: Mode in the journey

**Files:**

- Modify: `src/features/games/career.ts`
- Test: `src/features/games/games.test.ts`

**Interfaces:**

- Produces: `export type Mode = 'normal' | 'hard'`; `rerollsFor(region, mode)` (0 in Hard); `leagueFor(region, seed, mode, data)`; `simulate(data, team, region, seed, mode)`; `simulateMaster(data, team, region, seed, mode)`; `HARD_STRENGTH` per-region factor; `SilverTrip.mode?: Mode`.

- [ ] Step 1: tests: Hard league trainers all have 6; `rerollsFor('kanto','hard') === 0`; simulationRates Hard kanto `master` between 0.02 and 0.10; Normal calls without mode behave as before.
- [ ] Step 2: run, expect FAIL. Step 3: implement (Hard seeds prefixed `hard:`). Step 4: run, expect PASS.

### Task 4: Hard unlocks and passwords

**Files:**

- Create: `src/features/games/hard-progress.ts`
- Test: `src/features/games/games.test.ts`

**Interfaces:**

- Produces: `HARD_ORDER: CareerRegion[]` (kanto…paldea, nacional); `HARD_PASSWORDS: Record<CareerRegion, string>` (johto LUGIA, hoenn RAYQUAZA, sinnoh DIALGA, unova ZEKROM, kalos XERNEAS, alola SOLGALEO, galar ZACIAN, paldea KORAIDON, nacional MEWTWO); `HARD_KEY = 'mestre:hard:liberadas'`; `unlockedHard(): CareerRegion[]`; `unlockAfter(region): CareerRegion | null` (saves and returns the newly opened one); `redeemPassword(text): CareerRegion | null` (trim, uppercase, strip accents; opens it and every earlier one).

- [ ] Step 1: tests for each function, including `' lugia '`, `'Koraidon'`, `'xyz'` → null, Magnara opens only after paldea.
- [ ] Step 2: FAIL. Step 3: implement with `loadState`/`saveState`. Step 4: PASS.

### Task 5: Career page UI

**Files:**

- Modify: `src/pages/CareerPage.tsx`, `src/pages/games.css`, `src/lib/guides.ts` (Como jogar: Hard paragraph)
- Test: `e2e/games.spec.ts`

- [ ] Step 1: e2e: Normal/Hard toggle visible; in Hard only Kanto clickable, Johto shows lock and "Zere Kanto no Hard"; typing `lugia` in "Tenho uma senha" opens Johto; Hard run starts with 0 trocas.
- [ ] Step 2: implement: `Run.mode`, `runKey(day, region, mode)` (`mestre:{day}:{region}:hard` for Hard), selector (radiogroup, `tb-button` style), locks, password field, success message with the new password after becoming Master in Hard, Magnara card text "18 ginásios · Liga das Lendas", "Hard" on share text and trainer card, `SilverTrip.mode`.
- [ ] Step 3: `npm run build && npm run test:e2e -- e2e/games.spec.ts`, expect PASS.

### Task 6: Arceus double battle simulation

**Files:**

- Modify: `src/features/games/career.ts`, `src/features/games/career-data.ts` (`ARCEUS = 493`)
- Test: `src/features/games/games.test.ts`

**Interfaces:**

- Produces: `interface ArceusTurn { mine: number; red: number; type: string; target: 'mine' | 'red'; mineHp: number; redHp: number; arceusHp: number; fainted?: 'mine' | 'red' }`; `simulateArceus(data, team, seed): { won: boolean; turns: ArceusTurn[] }`; `arceusResultKey(seed)`.

- [ ] Step 1: tests: deterministic by seed; ends with `arceusHp <= 0` (won) or all 6 of the player's down (lost) even if Red has Pokémon left; Arceus' `type` each turn is the type with the highest `typeMultiplier` against one of the two in the field; won rate for teams that beat Hard Red is between 0.1 and 0.35 (simulation).
- [ ] Step 2: FAIL. Step 3: implement: Arceus HP pool = 6 Pokémon worth; each turn both allies deal damage scaled by BST and `attack(mon, arceus-with-current-type)`, Arceus hits one target for damage scaled by its BST (720) and the chosen type's multiplier. Step 4: PASS.

### Task 7: Arceus page (cutscene + battle)

**Files:**

- Create: `src/pages/ArceusPage.tsx`; Modify: `src/App.tsx` (route `/jogos/mestre-pokemon/monte-prateado/arceus`), `src/pages/MtSilverPage.tsx` (after a won Hard Red: button "A montanha treme…"), `src/pages/games.css` (`ar-*` classes)
- Test: `e2e/games.spec.ts`

- [ ] Step 1: e2e: direct visit without trip redirects to `/jogos/mestre-pokemon/`; with a seeded won Hard trip in `localStorage`, the intro plays and "Pular" reaches the end screen.
- [ ] Step 2: implement: intro timeline like Mt. Silver (`INTRO` steps: shaking, light from the sky, Arceus silhouette, Arceus lit, Red turns beside you "…", "Arceus desafia vocês!"), tap skips; arena with Arceus (official sprite 493, large boss HP bar, current type badge), your back sprite and Red's back sprite side by side, dialog lines per turn; end screen with share ("Venci o Arceus com o Red!"). Respect `prefers-reduced-motion`. Result saved under `arceusResultKey`, no retry.
- [ ] Step 3: build + e2e PASS.

### Task 8: Changelog and full CI

- [ ] Add PT/EN lines to the 0.9.9 entry (Hard mode, unlocks/passwords, type AI). Do not mention Arceus (secret, like Red).
- [ ] Run the full CI command list; expect all green. Commit once: `Mestre Pokémon: modo Hard 6v6, IA de tipos e final secreto`.
