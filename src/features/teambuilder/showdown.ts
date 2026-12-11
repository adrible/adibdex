import type { TbDex } from './data';
import { STAT_KEYS, teraType, type Team, type TeamMember } from './team';

/*
 * The team as Pokémon Showdown's import/export text (Teambuilder → Import from text), the
 * format players paste between builders:
 *
 *   Charizard @ Charizardite Y
 *   Ability: Blaze
 *   Level: 50
 *   Shiny: Yes
 *   Tera Type: Fire        (Scarlet/Violet; "Gigantamax: Yes" in Sword/Shield)
 *   EVs: 2 HP / 32 SpA / 32 Spe
 *   Timid Nature
 *   - Heat Wave
 *
 * Showdown keeps Champions' Stat Points in the EVs line. A Mega is written as the Pokémon that
 * holds the stone, as in the games: it Mega Evolves in battle. Names are the English ones
 * Showdown knows; it reads species by their letters, so "Raichu Alola" finds Raichu-Alola.
 */
const SHOWDOWN_STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];

/** "Raichu Alola" → "Raichu-Alola": the base species, then the form, as Showdown writes it. */
function speciesName(dex: TbDex, id: string) {
  const pokemon = dex.byId.get(id);
  if (!pokemon) return id;
  const base = pokemon.base && dex.byId.get(pokemon.base);
  if (base && pokemon.name.startsWith(`${base.name} `))
    return `${base.name}-${pokemon.name.slice(base.name.length + 1).replace(/ /g, '-')}`;
  // Casual regional forms have no base: "Tauros Paldea Combat Breed" → "Tauros-Paldea-Combat",
  // "Darmanitan Galar Standard" → "Darmanitan-Galar".
  if (pokemon.regional)
    return pokemon.name.replace(
      / (Alola|Galar|Hisui|Paldea)(?: (Combat|Blaze|Aqua))?\b.*$/,
      (_, region: string, breed?: string) => `-${region}${breed ? `-${breed}` : ''}`,
    );
  return pokemon.name;
}

export function memberToShowdown(dex: TbDex, team: Team, member: TeamMember): string {
  const competitive = team.mode === 'competitive';
  const item = member.item && dex.items[member.item]?.name;
  const lines = [`${speciesName(dex, member.species)}${item ? ` @ ${item}` : ''}`];
  const ability = !dex.noAbilities && dex.abilities[member.ability]?.name;
  if (ability) lines.push(`Ability: ${ability}`);
  if (competitive) lines.push(`Level: ${dex.rules.level}`);
  if (member.shiny) lines.push('Shiny: Yes');
  if (member.gmax && dex.mechanics?.gmax?.[member.species]) lines.push('Gigantamax: Yes');
  if (dex.mechanics?.tera) lines.push(`Tera Type: ${teraType(dex, member)}`);
  if (competitive) {
    const sp = STAT_KEYS.flatMap((_, i) =>
      member.sp[i] ? [`${member.sp[i]} ${SHOWDOWN_STATS[i]}`] : [],
    );
    if (sp.length) lines.push(`EVs: ${sp.join(' / ')}`);
  }
  if (!dex.noNatures && member.nature)
    lines.push(`${member.nature[0].toUpperCase()}${member.nature.slice(1)} Nature`);
  for (const id of member.moves) lines.push(`- ${dex.moves[id]?.name ?? id}`);
  return lines.join('\n');
}

export const teamToShowdown = (dex: TbDex, team: Team) =>
  team.members.map((member) => memberToShowdown(dex, team, member)).join('\n\n') + '\n';
