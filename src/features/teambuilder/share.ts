import type { FormatId, StatTuple, TbDex } from './data';
import { NATURES, TEAM_SIZE, newMember, setSp, type Team, type TeamMember } from './team';

/*
 * The whole team travels in the link, so nothing is stored on a server.
 * Competitive: "1~vgc~species,item,ability,nature,move.move.move.move,sp.sp.sp.sp.sp.sp~..."
 * Casual:      "c~scarlet-violet~species,item,ability,,move.move.move.move,~..."
 * IDs only use [a-z0-9] (games also "-"), so the separators never collide. The text is
 * compressed with deflate-raw when the browser supports it ("z" prefix) and kept as is
 * otherwise ("t").
 */
const COMPETITIVE = '1';
const CASUAL = 'c';

export function teamToText(team: Team): string {
  const casual = team.mode === 'casual';
  const members = team.members.map((m) =>
    [
      m.species,
      m.item,
      m.ability,
      casual ? '' : m.nature,
      m.moves.join('.'),
      casual ? '' : m.sp.join('.'),
    ].join(','),
  );
  return casual
    ? [CASUAL, team.game, ...members].join('~')
    : [COMPETITIVE, team.format, ...members].join('~');
}

export type TeamHeader = Omit<Team, 'members'>;

export function readHeader(text: string): TeamHeader | null {
  const [version, second = ''] = text.split('~');
  if (version === COMPETITIVE)
    return { mode: 'competitive', format: second === 'bss' ? 'bss' : 'vgc', game: 'champions' };
  if (version === CASUAL && /^[a-z0-9-]+$/.test(second))
    return { mode: 'casual', format: 'vgc', game: second };
  return null;
}

/** Reads a team for the given data; whatever is not legal there is dropped. */
export function textToTeam(text: string, dex: TbDex): Team | null {
  const header = readHeader(text);
  if (!header) return null;
  const competitive = header.mode === 'competitive';
  const format: FormatId =
    competitive && dex.formats.some((f) => f.id === header.format) ? header.format : 'vgc';
  const members: TeamMember[] = [];
  for (const part of text.split('~').slice(2, 2 + TEAM_SIZE)) {
    const [species, item, ability, nature, moves = '', sp = ''] = part.split(',');
    const pokemon = dex.byId.get(species);
    if (!pokemon || pokemon.mega) continue;
    const member = newMember(pokemon);
    if (item && dex.items[item]) member.item = item;
    if (pokemon.abilities.includes(ability)) member.ability = ability;
    if (competitive && NATURES[nature]) member.nature = nature;
    member.moves = [...new Set(moves.split('.'))]
      .filter((id) => pokemon.moves.includes(id))
      .slice(0, 4);
    if (competitive) {
      let points = member.sp;
      sp.split('.')
        .slice(0, 6)
        .forEach((value, i) => (points = setSp(points, i, Number(value)) as StatTuple));
      member.sp = points;
    }
    members.push(member);
  }
  return { ...header, format, members };
}

/** Carries the members over to another mode or game, keeping what still exists there. */
export function moveTeam(team: Team, header: TeamHeader, dex: TbDex): Team {
  const text = teamToText({ ...team, ...header });
  return textToTeam(text, dex) ?? { ...header, members: [] };
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const body = new Response(new Uint8Array(bytes)).body!.pipeThrough(stream);
  return new Uint8Array(await new Response(body).arrayBuffer());
}

const canCompress = () =>
  typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function encodeTeam(team: Team): Promise<string> {
  const bytes = new TextEncoder().encode(teamToText(team));
  if (!canCompress()) return `t${toBase64Url(bytes)}`;
  return `z${toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
}

export async function decodeText(code: string): Promise<string | null> {
  try {
    const kind = code[0];
    let bytes = fromBase64Url(code.slice(1));
    if (kind === 'z') {
      if (!canCompress()) return null;
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    } else if (kind !== 't') return null;
    const text = new TextDecoder().decode(bytes);
    return readHeader(text) ? text : null;
  } catch {
    return null;
  }
}

export async function decodeTeam(code: string, dex: TbDex): Promise<Team | null> {
  const text = await decodeText(code);
  return text ? textToTeam(text, dex) : null;
}
