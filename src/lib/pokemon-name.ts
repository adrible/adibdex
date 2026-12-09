/*
 * Display names of Pokémon from their PokeAPI slugs. Slugs stay as they are in URLs and data;
 * only what the user reads changes. Mega Evolutions and Primal forms always read
 * "Mega Charizard X" / "Primal Groudon" (prefix, name, then X/Y/Z), never "Charizard Mega X".
 * No app imports: functions/ bundles this file through team-preview.ts.
 */

const SPECIAL_NAMES: Record<string, string> = {
  'mr-mime': 'Mr. Mime',
  'mime-jr': 'Mime Jr.',
  'type-null': 'Type: Null',
  'ho-oh': 'Ho-Oh',
  'jangmo-o': 'Jangmo-o',
  'hakamo-o': 'Hakamo-o',
  'kommo-o': 'Kommo-o',
};

const capitalize = (word: string) => (word ? word[0].toUpperCase() + word.slice(1) : word);

/** "porygon-z" → "Porygon Z", keeping the few names with their own spelling (Mr. Mime, Ho-Oh). */
export function titleCaseName(slug: string): string {
  return SPECIAL_NAMES[slug] ?? slug.split('-').map(capitalize).join(' ');
}

/** Base slug, "mega" or "primal", and the optional X/Y/Z letter. */
const MEGA_SLUG = /^(.+?)-(mega|primal)(?:-([xyz]))?$/;

/** "charizard-mega-x" → "Mega Charizard X", "groudon-primal" → "Primal Groudon"; null otherwise. */
export function megaDisplayName(slug: string): string | null {
  const match = MEGA_SLUG.exec(slug.toLowerCase());
  if (!match) return null;
  const [, base, kind, letter] = match;
  return [capitalize(kind), titleCaseName(base), letter?.toUpperCase()].filter(Boolean).join(' ');
}

/** The name shown for a Pokémon slug: "Mega Charizard X", "Ho-Oh", "Porygon Z". */
export function pokemonName(slug: string): string {
  return megaDisplayName(slug) ?? titleCaseName(slug);
}
