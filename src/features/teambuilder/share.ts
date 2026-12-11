import { codeToText, textToCode } from '@/lib/team-code';
import { canLearn, type FormatId, type StatTuple, type TbDex } from './data';
import {
  NATURES,
  TEAM_SIZE,
  newMember,
  setSp,
  teraTypes,
  type Team,
  type TeamMember,
} from './team';

/*
 * The whole team travels in the link, so nothing is stored on a server.
 * Competitive: "1~vgc~species,item,ability,nature,move.move.move.move,sp.sp.sp.sp.sp.sp~..."
 * Casual:      "c~scarlet-violet~species,item,ability,nature,move.move.move.move,~..."
 * After the Stat Points come the flags ("s" shiny, "g" Gigantamax) and the Tera Type
 * ("fire", "stellar"), both left out when empty; older links without them read as before.
 * IDs only use [a-z0-9] (games also "-"), so the separators never collide. The text is
 * compressed with deflate-raw when the browser supports it ("z" prefix) and kept as is
 * otherwise ("t").
 */
const COMPETITIVE = '1';
const CASUAL = 'c';

export function teamToText(team: Team): string {
  const casual = team.mode === 'casual';
  const members = team.members.map((m) => {
    const flags = `${m.shiny ? 's' : ''}${m.gmax ? 'g' : ''}`;
    const extra = m.tera ? [flags, m.tera.toLowerCase()] : flags ? [flags] : [];
    return [
      m.species,
      m.item,
      m.ability,
      m.nature,
      m.moves.join('.'),
      casual ? '' : m.sp.join('.'),
      ...extra,
    ].join(',');
  });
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
    const [species, item, ability, nature, moves = '', sp = '', flags = '', tera = ''] =
      part.split(',');
    const pokemon = dex.byId.get(species);
    if (!pokemon || pokemon.mega) continue;
    const member = newMember(pokemon);
    if (item && dex.items[item]) member.item = item;
    if (flags.includes('s')) member.shiny = true;
    if (flags.includes('g') && dex.mechanics?.gmax?.[species]) member.gmax = true;
    const teraName = dex.mechanics?.tera && teraTypes(dex).find((t) => t.toLowerCase() === tera);
    if (teraName) member.tera = teraName;
    if (pokemon.abilities.includes(ability)) member.ability = ability;
    if (NATURES[nature]) member.nature = nature;
    member.moves = [...new Set(moves.split('.'))].filter((id) => canLearn(pokemon, id)).slice(0, 4);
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

export const encodeTeam = (team: Team) => textToCode(teamToText(team));

export async function decodeText(code: string): Promise<string | null> {
  const text = await codeToText(code);
  return text && readHeader(text) ? text : null;
}

export async function decodeTeam(code: string, dex: TbDex): Promise<Team | null> {
  const text = await decodeText(code);
  return text ? textToTeam(text, dex) : null;
}
