import { loadState, saveState } from './daily';
import type { CareerRegion } from './career-data';

/*
 * Mestre Pokémon HARD opens one region at a time: becoming Pokémon Master in one opens the
 * next, and Magnara only after all nine. Progress stays on the device; each region has a simple
 * password, the same for everyone (a legendary of it), to bring it back on another device.
 */

export const HARD_ORDER: CareerRegion[] = [
  'kanto',
  'johto',
  'hoenn',
  'sinnoh',
  'unova',
  'kalos',
  'alola',
  'galar',
  'paldea',
  'nacional',
];

export const HARD_PASSWORDS: Partial<Record<CareerRegion, string>> = {
  johto: 'LUGIA',
  hoenn: 'RAYQUAZA',
  sinnoh: 'DIALGA',
  unova: 'ZEKROM',
  kalos: 'XERNEAS',
  alola: 'SOLGALEO',
  galar: 'ZACIAN',
  paldea: 'KORAIDON',
  nacional: 'MEWTWO',
};

export const HARD_KEY = 'mestre:hard:liberadas';

/** How many regions are open, counted in HARD_ORDER (at least Kanto). */
const openCount = () => {
  const saved = loadState<number>(HARD_KEY);
  return typeof saved === 'number' && saved >= 1
    ? Math.min(Math.floor(saved), HARD_ORDER.length)
    : 1;
};

/** Regions open in Hard, in order. */
export const unlockedHard = () => HARD_ORDER.slice(0, openCount());

export const isHardOpen = (region: CareerRegion) => HARD_ORDER.indexOf(region) < openCount();

/** The region that opens a locked one (the one before it). */
export const hardPrevious = (region: CareerRegion) =>
  HARD_ORDER[HARD_ORDER.indexOf(region) - 1] ?? null;

/** After becoming Master in a region in Hard: opens the next one, returned if it is new. */
export function unlockAfter(region: CareerRegion): CareerRegion | null {
  const next = HARD_ORDER.indexOf(region) + 1;
  if (next <= 0 || next >= HARD_ORDER.length || next < openCount()) return null;
  saveState(HARD_KEY, next + 1);
  return HARD_ORDER[next];
}

/** A typed password, without spaces, accents or case. */
export const normalizePassword = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toUpperCase();

/**
 * A cheat, as in the old games: the next free journey starts with a perfect team (Mega
 * Rayquaza, Mega Mewtwo X, Primal Kyogre, Primal Groudon, Mega Metagross and Eternatus).
 */
export const PERFECT_PASSWORD = 'MESTRE';
export const PERFECT_TEAM = [10079, 10043, 10077, 10078, 10076, 890];
export const PERFECT_KEY = 'mestre:time-perfeito';

/** A password typed by the player: opens its region and every one before it. */
export function redeemPassword(text: string): CareerRegion | null {
  const word = normalizePassword(text);
  const region = HARD_ORDER.find((r) => HARD_PASSWORDS[r] === word);
  if (!region) return null;
  const count = HARD_ORDER.indexOf(region) + 1;
  if (count > openCount()) saveState(HARD_KEY, count);
  return region;
}
