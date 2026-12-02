/*
 * Daily puzzles: everyone gets the same puzzle on the same day (Brasília time), built from a
 * seeded random generator. Progress stays on this device.
 */

export function todayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** "2026-12-01" → "01/12". */
export const shortDate = (key: string) => key.slice(8, 10) + '/' + key.slice(5, 7);

function hash(text: string) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

/** Seeded generator (mulberry32): the same seed always gives the same numbers. */
export function seededRandom(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], random: () => number) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function loadState<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`adibdex-games:${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveState(key: string, value: unknown) {
  try {
    localStorage.setItem(`adibdex-games:${key}`, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode): the game still works for this visit.
  }
}
