import type { FormatId, StatTuple, TbDex } from './data';
import { NATURES, TEAM_SIZE, newMember, setSp, type Team, type TeamMember } from './team';

/*
 * The whole team travels in the link, so nothing is stored on a server.
 * Text form: "1~vgc~species,item,ability,nature,move.move.move.move,sp.sp.sp.sp.sp.sp~..."
 * Showdown IDs only use [a-z0-9], so the separators never collide. The text is compressed
 * with deflate-raw when the browser supports it ("z" prefix) and kept as is otherwise ("t").
 */
const VERSION = '1';

export function teamToText(team: Team): string {
  const members = team.members.map((m) =>
    [m.species, m.item, m.ability, m.nature, m.moves.join('.'), m.sp.join('.')].join(','),
  );
  return [VERSION, team.format, ...members].join('~');
}

export function textToTeam(text: string, dex: TbDex): Team | null {
  const [version, format, ...parts] = text.split('~');
  if (version !== VERSION) return null;
  const formatId: FormatId = dex.formats.some((f) => f.id === format)
    ? (format as FormatId)
    : 'vgc';
  const members: TeamMember[] = [];
  for (const part of parts.slice(0, TEAM_SIZE)) {
    const [species, item, ability, nature, moves = '', sp = ''] = part.split(',');
    const pokemon = dex.byId.get(species);
    if (!pokemon || pokemon.mega) continue;
    const member = newMember(pokemon);
    if (item && dex.items[item]) member.item = item;
    if (pokemon.abilities.includes(ability)) member.ability = ability;
    if (NATURES[nature]) member.nature = nature;
    member.moves = [...new Set(moves.split('.'))]
      .filter((id) => pokemon.moves.includes(id))
      .slice(0, 4);
    let points = member.sp;
    sp.split('.')
      .slice(0, 6)
      .forEach((value, i) => (points = setSp(points, i, Number(value)) as StatTuple));
    member.sp = points;
    members.push(member);
  }
  return { format: formatId, members };
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const body = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(body).arrayBuffer());
}

const canCompress = () =>
  typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function encodeTeam(team: Team): Promise<string> {
  const bytes = new TextEncoder().encode(teamToText(team));
  if (!canCompress()) return `t${toBase64Url(bytes)}`;
  return `z${toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
}

export async function decodeTeam(code: string, dex: TbDex): Promise<Team | null> {
  try {
    const kind = code[0];
    let bytes = fromBase64Url(code.slice(1));
    if (kind === 'z') {
      if (!canCompress()) return null;
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    } else if (kind !== 't') return null;
    return textToTeam(new TextDecoder().decode(bytes), dex);
  } catch {
    return null;
  }
}
