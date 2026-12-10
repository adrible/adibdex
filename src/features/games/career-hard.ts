import type { GameMon, GamesIndex } from './data';
import { seededRandom } from './daily';
import { LEAGUES, type CareerRegion, type League, type Trainer } from './career-data';

/*
 * Mestre Pokémon HARD: every trainer has 6 Pokémon. Teams come from the rematches of the games:
 * the Leaders tournaments of the Pokémon World Tournament (PWT) in Black 2/White 2, where the
 * leaders from Kanto to Unova bring 6 (Hoenn's Wallace: his PWT Champions team). Trainers with
 * no team of 6 in the games keep their largest one, completed with fully evolved Pokémon of
 * their type from the same region, always the same ones for that trainer.
 *
 * Rule (Gabriel): a team of 6 already in Normal is kept as it is in Hard, and a trainer who has
 * a team of 6 in another Normal league (Lance, Elite Four in Kanto and champion in Johto) brings
 * that one instead of being completed.
 */

/** Teams of 6 from the games, by `name:type` (one team per person and specialty). */
export const HARD_TEAMS: Record<string, number[]> = {
  'Brock:rock': [95, 76, 141, 139, 142, 369],
  'Misty:water': [121, 55, 119, 131, 80, 9],
  'Lt. Surge:electric': [26, 101, 462, 466, 135, 181],
  'Erika:grass': [45, 3, 71, 103, 465, 182],
  'Janine:poison': [49, 110, 168, 169, 24, 73],
  'Sabrina:psychic': [65, 97, 122, 199, 196, 124],
  'Blaine:fire': [59, 38, 6, 467, 136, 78],
  'Giovanni:ground': [464, 76, 105, 28, 34, 31],
  'Falkner:flying': [18, 22, 85, 430, 178, 164],
  'Bugsy:bug': [212, 213, 214, 127, 205, 469],
  'Whitney:normal': [241, 40, 128, 424, 217, 36],
  'Morty:ghost': [94, 429, 354, 477, 302, 478],
  'Chuck:fighting': [62, 68, 237, 107, 106, 57],
  'Jasmine:steel': [208, 462, 205, 227, 376, 303],
  'Pryce:ice': [473, 124, 87, 91, 131, 461],
  'Clair:dragon': [149, 230, 334, 373, 621, 445],
  'Roxanne:rock': [476, 348, 346, 306, 369, 76],
  'Brawly:fighting': [297, 308, 286, 68, 237, 214],
  'Wattson:electric': [310, 462, 101, 311, 312, 26],
  'Flannery:fire': [324, 323, 219, 257, 229, 467],
  'Norman:normal': [289, 327, 352, 351, 295, 335],
  'Winona:flying': [334, 279, 277, 227, 357, 430],
  'Tate & Liza:psychic': [338, 337, 178, 326, 475, 282],
  'Wallace:water': [350, 319, 365, 272, 260, 121],
  'Roark:rock': [409, 476, 185, 95, 76, 369],
  'Gardenia:grass': [407, 455, 421, 465, 470, 389],
  'Fantina:ghost': [429, 426, 442, 477, 479, 94],
  'Maylene:fighting': [448, 392, 454, 475, 308, 68],
  'Crasher Wake:water': [419, 395, 457, 423, 195, 130],
  'Byron:steel': [411, 208, 437, 462, 306, 205],
  'Candice:ice': [478, 460, 461, 471, 473, 362],
  'Volkner:electric': [466, 405, 26, 479, 135, 101],
  'Burgh:bug': [542, 416, 558, 589, 617, 632],
  'Elesa:electric': [523, 181, 596, 587, 604, 618],
  'Clay:ground': [530, 344, 553, 537, 473, 623],
  'Skyla:flying': [581, 521, 528, 630, 567, 628],
  'Drayden:dragon': [612, 621, 635, 330, 334, 373],
  'Cilan:grass': [512, 598, 556, 189, 547, 549],
  'Lenora:normal': [505, 531, 36, 586, 115, 206],
  'Brycen:ice': [615, 614, 584, 461, 87, 365],
};

const keyOf = (trainer: Trainer) => `${trainer.name}:${trainer.type ?? 'champion'}`;

/** Every trainer's teams of 6 in the Normal leagues, by `name:type`, then by name. */
const NORMAL_SIXES = (() => {
  const sixes = new Map<string, number[]>();
  for (const league of Object.values(LEAGUES))
    for (const t of [
      ...league.gyms,
      ...league.elite,
      league.champion,
      ...(league.master ? [league.master] : []),
    ])
      if (t.team.length >= 6) {
        if (!sixes.has(keyOf(t))) sixes.set(keyOf(t), t.team);
        if (!sixes.has(t.name)) sixes.set(t.name, t.team);
      }
  return sixes;
})();

/** Fully evolved, everyday Pokémon (no legendaries, Megas, Paradox or Ultra Beasts). */
const everyday = (m: GameMon) =>
  m.final &&
  !['legendary', 'mythical', 'mega-form', 'paradox', 'ultra-beast'].some((f) =>
    m.flags.includes(f),
  );

/**
 * The trainer's team of 6 in Hard: their team of 6 from Normal, untouched; else their team from
 * the games, or the largest one completed
 * with Pokémon of their type (a champion's: the types of their own team). Their ace, last in
 * the normal team, stays last.
 */
export function hardTeam(region: CareerRegion, trainer: Trainer, data: GamesIndex): number[] {
  if (trainer.team.length >= 6) return [...trainer.team];
  const normal = NORMAL_SIXES.get(keyOf(trainer)) ?? NORMAL_SIXES.get(trainer.name);
  if (normal) return [...normal];
  const ace = trainer.team[trainer.team.length - 1];
  const team = [...(HARD_TEAMS[keyOf(trainer)] ?? trainer.team)];
  if (team.length < 6) {
    const types = trainer.type
      ? [trainer.type]
      : [...new Set(trainer.team.flatMap((id) => data.byId.get(id)?.types ?? []))];
    const fits = (m: GameMon) =>
      everyday(m) && m.types.some((t) => types.includes(t)) && !team.includes(m.id);
    const local = data.species.filter(
      (m) => fits(m) && (region === 'nacional' || m.region === region),
    );
    const random = seededRandom(`hard:${region}:${keyOf(trainer)}`);
    for (const pool of [local, data.species.filter(fits)]) {
      const options = pool.filter((m) => !team.includes(m.id));
      while (team.length < 6 && options.length)
        team.push(options.splice(Math.floor(random() * options.length), 1)[0].id);
    }
  }
  // The ace goes last: the normal team's, or else the strongest.
  const last = team.includes(ace)
    ? ace
    : team.reduce((a, b) => ((data.byId.get(b)?.bst ?? 0) > (data.byId.get(a)?.bst ?? 0) ? b : a));
  team.splice(team.indexOf(last), 1);
  return [...team, last];
}

/** A league with every trainer at 6 Pokémon. */
export function hardLeague(region: CareerRegion, league: League, data: GamesIndex): League {
  const full = (t: Trainer) => ({ ...t, team: hardTeam(region, t, data) });
  return {
    ...league,
    gyms: league.gyms.map(full),
    elite: league.elite.map(full),
    champion: full(league.champion),
    master: league.master && full(league.master),
  };
}
