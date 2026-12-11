import type { ModsData, TbDex } from './data';
import type { Team, TeamMember } from './team';

/*
 * The team as Cobblemon commands, one per member, to paste in Minecraft's chat in a world with
 * cheats (or as a server operator). /pokegive (alias of /givepokemon) gives the Pokémon to the
 * player who types it; it reads Cobblemon's Pokémon properties (PokemonProperties.kt):
 *
 *   /pokegive vulpix alolan level=50 shiny=yes ability=snowcloak nature=timid
 *     held_item=cobblemon:life_orb moves=moonblast,freezedry
 *
 * The species is its file name in the mod and a regional form is its aspect ("alolan"). Pixelmon
 * needs nothing of its own: its Pokémon Editor imports the Showdown text.
 */
export function memberToCobblemon(
  dex: TbDex,
  member: TeamMember,
  cobblemon: ModsData['cobblemon'],
): string {
  const words = cobblemon.pokemon[member.species] ?? member.species;
  const parts = ['/pokegive', words, 'level=50'];
  if (member.shiny) parts.push('shiny=yes');
  if (member.ability && dex.abilities[member.ability]) parts.push(`ability=${member.ability}`);
  if (member.nature) parts.push(`nature=${member.nature}`);
  const item = member.item && cobblemon.items[member.item];
  if (item) parts.push(`held_item=${item}`);
  if (member.moves.length) parts.push(`moves=${member.moves.join(',')}`);
  return parts.join(' ');
}

export const teamToCobblemon = (dex: TbDex, team: Team, cobblemon: ModsData['cobblemon']) =>
  team.members.map((member) => memberToCobblemon(dex, member, cobblemon)).join('\n') + '\n';
