import { codeToText, textToCode } from '@/lib/team-code';

/*
 * A Nuzlocke run travels in the link like a Team Builder team, so nothing is stored on a
 * server: "n1~game~place,pokemon,status,nickname~...". Places are written by name (the list of
 * a game can grow without breaking old links), the Pokémon by its Pokédex ID (0 = none yet),
 * the status as one letter. Names lose "~" and "," so the separators never collide.
 */
const VERSION = 'n1';

/** The starter's entry: shown as "Inicial" / "Starter" in each language. */
export const STARTER_PLACE = '*starter';

export type NuzlockeStatus = 'alive' | 'box' | 'dead' | 'missed';

export const STATUS_CODES: Record<NuzlockeStatus, string> = {
  alive: 'a',
  box: 'b',
  dead: 'd',
  missed: 'm',
};

export interface NuzlockeEntry {
  place: string;
  /** Pokédex ID of the Pokémon (forms included), 0 when nothing was met yet. */
  pokemon: number;
  status: NuzlockeStatus;
  nickname: string;
}

export interface NuzlockeRun {
  game: string;
  entries: NuzlockeEntry[];
}

/** Places and nicknames can be anything the player types, but not the separators. */
export const cleanText = (text: string, max = 40) =>
  text
    .replace(/[~,\n\r\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trimStart()
    .slice(0, max);

const statusOf = (code: string): NuzlockeStatus =>
  (Object.entries(STATUS_CODES).find(([, letter]) => letter === code)?.[0] as NuzlockeStatus) ??
  'alive';

export function runToText(run: NuzlockeRun): string {
  return [
    VERSION,
    run.game,
    ...run.entries.map((e) =>
      [
        cleanText(e.place).trim(),
        e.pokemon || 0,
        STATUS_CODES[e.status],
        cleanText(e.nickname, 12).trim(),
      ].join(','),
    ),
  ].join('~');
}

export function textToRun(text: string): NuzlockeRun | null {
  const [version, game = '', ...parts] = text.split('~');
  if (version !== VERSION || !/^[a-z0-9-]+$/.test(game)) return null;
  const entries = parts.slice(0, MAX_ENTRIES).flatMap((part) => {
    const [place = '', pokemon = '0', status = 'a', nickname = ''] = part.split(',');
    const id = Number(pokemon);
    if (!place.trim()) return [];
    return [
      {
        place: cleanText(place).trim(),
        pokemon: Number.isSafeInteger(id) && id > 0 ? id : 0,
        status: statusOf(status),
        nickname: cleanText(nickname, 12).trim(),
      },
    ];
  });
  return { game, entries };
}

/** More places than any game has, with room for custom ones. */
export const MAX_ENTRIES = 150;

export const encodeRun = (run: NuzlockeRun) => textToCode(runToText(run));

export async function decodeRun(code: string): Promise<NuzlockeRun | null> {
  const text = await codeToText(code);
  return text ? textToRun(text) : null;
}

/** Still able to fight: in the party or resting in the box. */
export const isSurvivor = (entry: NuzlockeEntry) =>
  entry.pokemon > 0 && (entry.status === 'alive' || entry.status === 'box');

/** Nuzlocke rule: one encounter per place, so a place already logged is taken. */
export const usedPlaces = (run: NuzlockeRun) =>
  new Set(run.entries.map((e) => e.place.toLowerCase()));

export function counts(run: NuzlockeRun) {
  const result: Record<NuzlockeStatus, number> = { alive: 0, box: 0, dead: 0, missed: 0 };
  for (const entry of run.entries)
    if (entry.pokemon || entry.status === 'missed') result[entry.status]++;
  return result;
}

/** Route names are numbered the same in Portuguese ("Route 1" → "Rota 1"). */
export function placeLabel(name: string, portuguese: boolean): string {
  if (!portuguese) return name;
  return name.replace(/^(Sea )?Route (\d+)$/, (_, sea, n) =>
    sea ? `Rota Marítima ${n}` : `Rota ${n}`,
  );
}

/** Numbered routes first, in order, then the other places alphabetically. */
export function sortPlaces<T extends { name: string }>(places: T[]): T[] {
  const route = (name: string) => /^(?:Sea )?Route (\d+)$/.exec(name)?.[1];
  return [...places].sort((a, b) => {
    const ra = route(a.name);
    const rb = route(b.name);
    if (ra && rb) return Number(ra) - Number(rb);
    if (ra) return -1;
    if (rb) return 1;
    return a.name.localeCompare(b.name, 'en', { numeric: true });
  });
}

/** Main-series games from Kanto to Paldea, the same order as the Pokédex's game filter. */
export const NUZLOCKE_GAMES: { id: string; generation: number; lastSpecies: number }[] = [
  { id: 'red-blue', generation: 1, lastSpecies: 151 },
  { id: 'yellow', generation: 1, lastSpecies: 151 },
  { id: 'gold-silver', generation: 2, lastSpecies: 251 },
  { id: 'crystal', generation: 2, lastSpecies: 251 },
  { id: 'ruby-sapphire', generation: 3, lastSpecies: 386 },
  { id: 'emerald', generation: 3, lastSpecies: 386 },
  { id: 'firered-leafgreen', generation: 3, lastSpecies: 386 },
  { id: 'diamond-pearl', generation: 4, lastSpecies: 493 },
  { id: 'platinum', generation: 4, lastSpecies: 493 },
  { id: 'heartgold-soulsilver', generation: 4, lastSpecies: 493 },
  { id: 'black-white', generation: 5, lastSpecies: 649 },
  { id: 'black-2-white-2', generation: 5, lastSpecies: 649 },
  { id: 'x-y', generation: 6, lastSpecies: 721 },
  { id: 'omega-ruby-alpha-sapphire', generation: 6, lastSpecies: 721 },
  { id: 'sun-moon', generation: 7, lastSpecies: 802 },
  { id: 'ultra-sun-ultra-moon', generation: 7, lastSpecies: 807 },
  { id: 'lets-go-pikachu-lets-go-eevee', generation: 7, lastSpecies: 809 },
  { id: 'sword-shield', generation: 8, lastSpecies: 898 },
  { id: 'brilliant-diamond-shining-pearl', generation: 8, lastSpecies: 493 },
  { id: 'scarlet-violet', generation: 9, lastSpecies: 1025 },
];
