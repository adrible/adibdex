import { localized } from '@/lib/language';
import type { Region } from './data';

/** A trainer to beat: gym leader, Elite Four member or champion, with their best Pokémon. */
export interface Trainer {
  name: string;
  /** Specialty type (gyms and Elite Four); the champion has none. */
  type?: string;
  /** The whole team, by National Pokédex number, as in the games (ace last). */
  team: number[];
  /** Badge (or trial prize) won by beating a gym. */
  badge?: string;
}

export interface League {
  gyms: Trainer[];
  /** Title of the step before the champion. */
  eliteTitle: string;
  elite: Trainer[];
  champion: Trainer;
  /** A secret last battle after the champion (the mega region's Red, on Mt. Silver). */
  master?: Trainer;
}

/** Showdown names the trainers without their generation, except for a few. */
const SPRITE_NAMES: Record<string, string> = {
  Lorelei: 'lorelei-gen3',
  Agatha: 'agatha-gen3',
  'Tate & Liza': 'tateandliza-gen6',
  Phoebe: 'phoebe-gen6',
  Drake: 'drake-gen3',
  Iris: 'iris-gen5bw2',
  Karen: 'karen-gen2',
  Nemona: 'nemona-v',
  Kieran: 'kieran-champion',
};

/** Trainer sprite from Pokémon Showdown's avatars ("Lt. Surge" → ltsurge.png). */
export const trainerSpriteUrl = (trainer: Trainer) =>
  `https://play.pokemonshowdown.com/sprites/trainers/${
    SPRITE_NAMES[trainer.name] ?? trainer.name.toLowerCase().replace(/[^a-z]/g, '')
  }.png`;

/**
 * Magnara's gyms rotate: each type's gym is led, per journey, by one of these leaders (drawn
 * from the seed, so the daily challenge has the same ones for everyone). Teams are each
 * leader's own from the games (Gen 1–9 main games or their rematches), three of them, ace last;
 * the badge stays the gym's.
 */
export const MAGNARA_ROTATION: Record<string, Trainer[]> = {
  normal: [
    { name: 'Norman', type: 'normal', team: [288, 264, 289] },
    { name: 'Larry', type: 'normal', team: [775, 982, 398] },
  ],
  flying: [
    { name: 'Winona', type: 'flying', team: [357, 227, 334] },
    { name: 'Skyla', type: 'flying', team: [528, 521, 581] },
  ],
  bug: [
    { name: 'Burgh', type: 'bug', team: [544, 557, 542] },
    { name: 'Katy', type: 'bug', team: [919, 917, 216] },
  ],
  rock: [
    { name: 'Roark', type: 'rock', team: [74, 95, 408] },
    { name: 'Gordie', type: 'rock', team: [689, 874, 839] },
  ],
  grass: [
    { name: 'Gardenia', type: 'grass', team: [420, 387, 407] },
    { name: 'Ramos', type: 'grass', team: [189, 70, 673] },
  ],
  water: [
    { name: 'Wallace', type: 'water', team: [340, 364, 350] },
    { name: 'Crasher Wake', type: 'water', team: [130, 195, 419] },
  ],
  electric: [
    { name: 'Wattson', type: 'electric', team: [100, 82, 310] },
    { name: 'Volkner', type: 'electric', team: [26, 224, 405] },
  ],
  poison: [{ name: 'Janine', type: 'poison', team: [169, 110, 49] }],
  fairy: [{ name: 'Opal', type: 'fairy', team: [303, 468, 869] }],
  fighting: [
    { name: 'Maylene', type: 'fighting', team: [307, 67, 448] },
    { name: 'Bea', type: 'fighting', team: [237, 865, 68] },
  ],
  ground: [{ name: 'Giovanni', type: 'ground', team: [51, 34, 112] }],
  fire: [
    { name: 'Flannery', type: 'fire', team: [218, 323, 324] },
    { name: 'Kabu', type: 'fire', team: [38, 59, 851] },
  ],
  steel: [{ name: 'Byron', type: 'steel', team: [436, 208, 411] }],
  ghost: [
    { name: 'Allister', type: 'ghost', team: [778, 864, 94] },
    { name: 'Ryme', type: 'ghost', team: [354, 778, 972] },
  ],
  ice: [
    { name: 'Candice', type: 'ice', team: [215, 308, 460] },
    { name: 'Wulfric', type: 'ice', team: [460, 615, 713] },
    { name: 'Grusha', type: 'ice', team: [873, 975, 334] },
  ],
  psychic: [
    { name: 'Olympia', type: 'psychic', team: [561, 199, 678] },
    { name: 'Tulip', type: 'psychic', team: [981, 956, 282] },
  ],
  dragon: [
    { name: 'Drayden', type: 'dragon', team: [611, 621, 612] },
    { name: 'Raihan', type: 'dragon', team: [330, 844, 884] },
  ],
};

/** Sprites the player can pick for their trainer card (Pokémon Showdown avatars). */
export const PLAYER_SPRITES = [
  'ethan',
  'lyra',
  'brendan',
  'may',
  'lucas',
  'dawn',
  'hilbert',
  'hilda',
  'nate',
  'rosa',
  'calem',
  'serena',
  'elio',
  'selene',
  'victor',
  'gloria',
  'florian',
  'juliana',
];
export const playerSpriteUrl = (sprite: string) =>
  `https://play.pokemonshowdown.com/sprites/trainers/${sprite}.png`;

/**
 * Badge images from PokéAPI's sprites (badges/<n>.png), by region in gym order; Magnara (the
 * mega region) has its own, one per type; Alola's trials give Z-Crystals instead.
 */
const range = (from: number) => Array.from({ length: 8 }, (_, i) => from + i);
const BADGE_SPRITES: Partial<Record<string, number[]>> = {
  kanto: range(1),
  johto: range(9),
  hoenn: range(17),
  sinnoh: range(25),
  unova: range(33),
  kalos: range(43),
  galar: [51, 52, 53, 54, 56, 57, 59, 60],
  paldea: range(70),
};
const POKEAPI_SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites';
/** Z-Crystal item names by type (PokéAPI's item sprites). */
const Z_CRYSTALS: Record<string, string> = {
  normal: 'normalium',
  fire: 'firium',
  water: 'waterium',
  electric: 'electrium',
  grass: 'grassium',
  ice: 'icium',
  fighting: 'fightinium',
  poison: 'poisonium',
  ground: 'groundium',
  flying: 'flyinium',
  psychic: 'psychium',
  bug: 'buginium',
  rock: 'rockium',
  ghost: 'ghostium',
  dragon: 'dragonium',
  dark: 'darkinium',
  steel: 'steelium',
  fairy: 'fairium',
};
export const badgeSpriteUrl = (region: string, index: number, type?: string) => {
  // Magnara's own badges, one per type.
  if (region === 'nacional' && type)
    return `${import.meta.env.BASE_URL}games/insignias/${type}.png`;
  // Alola has trials, not badges: each one gives the Z-Crystal of its type.
  if (region === 'alola' && type) return `${POKEAPI_SPRITES}/items/${Z_CRYSTALS[type]}-z--bag.png`;
  const id = BADGE_SPRITES[region]?.[index];
  return id ? `${POKEAPI_SPRITES}/badges/${id}.png` : null;
};

export type CareerRegion = Exclude<Region, 'hisui'> | 'nacional';

const badge = (pt: string, en: string) => localized(`Insígnia ${pt}`, `${en} Badge`);
const ELITE = 'Elite Four';

export const LEAGUES: Record<CareerRegion, League> = {
  kanto: {
    gyms: [
      { name: 'Brock', type: 'rock', team: [74, 95], badge: badge('da Rocha', 'Boulder') },
      { name: 'Misty', type: 'water', team: [120, 121], badge: badge('da Cascata', 'Cascade') },
      {
        name: 'Lt. Surge',
        type: 'electric',
        team: [100, 25, 26],
        badge: badge('do Trovão', 'Thunder'),
      },
      {
        name: 'Erika',
        type: 'grass',
        team: [71, 114, 45],
        badge: badge('do Arco-íris', 'Rainbow'),
      },
      { name: 'Koga', type: 'poison', team: [109, 89, 109, 110], badge: badge('da Alma', 'Soul') },
      {
        name: 'Sabrina',
        type: 'psychic',
        team: [64, 122, 49, 65],
        badge: badge('do Pântano', 'Marsh'),
      },
      {
        name: 'Blaine',
        type: 'fire',
        team: [58, 77, 78, 59],
        badge: badge('do Vulcão', 'Volcano'),
      },
      {
        name: 'Giovanni',
        type: 'ground',
        team: [111, 51, 31, 34, 111],
        badge: badge('da Terra', 'Earth'),
      },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Lorelei', type: 'ice', team: [87, 91, 80, 124, 131] },
      { name: 'Bruno', type: 'fighting', team: [95, 107, 106, 95, 68] },
      { name: 'Agatha', type: 'ghost', team: [94, 42, 93, 24, 94] },
      { name: 'Lance', type: 'dragon', team: [130, 148, 148, 142, 149] },
    ],
    champion: { name: 'Blue', team: [18, 65, 112, 103, 130, 6] },
  },
  johto: {
    gyms: [
      { name: 'Falkner', type: 'flying', team: [16, 17], badge: badge('Zéfiro', 'Zephyr') },
      { name: 'Bugsy', type: 'bug', team: [11, 14, 123], badge: badge('Colmeia', 'Hive') },
      { name: 'Whitney', type: 'normal', team: [35, 241], badge: badge('da Planície', 'Plain') },
      { name: 'Morty', type: 'ghost', team: [92, 93, 93, 94], badge: badge('da Névoa', 'Fog') },
      { name: 'Chuck', type: 'fighting', team: [57, 62], badge: badge('da Tempestade', 'Storm') },
      { name: 'Jasmine', type: 'steel', team: [81, 81, 208], badge: badge('Mineral', 'Mineral') },
      { name: 'Pryce', type: 'ice', team: [86, 87, 221], badge: badge('da Geleira', 'Glacier') },
      {
        name: 'Clair',
        type: 'dragon',
        team: [148, 148, 130, 230],
        badge: badge('da Ascensão', 'Rising'),
      },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Will', type: 'psychic', team: [178, 124, 103, 80, 178] },
      { name: 'Koga', type: 'poison', team: [168, 49, 205, 89, 169] },
      { name: 'Bruno', type: 'fighting', team: [237, 106, 107, 95, 68] },
      { name: 'Karen', type: 'dark', team: [197, 45, 94, 198, 229] },
    ],
    champion: { name: 'Lance', team: [130, 149, 149, 142, 6, 149] },
  },
  hoenn: {
    gyms: [
      { name: 'Roxanne', type: 'rock', team: [74, 299], badge: badge('da Pedra', 'Stone') },
      {
        name: 'Brawly',
        type: 'fighting',
        team: [66, 296],
        badge: badge('do Punho', 'Knuckle'),
      },
      {
        name: 'Wattson',
        type: 'electric',
        team: [81, 100, 82],
        badge: badge('Dínamo', 'Dynamo'),
      },
      {
        name: 'Flannery',
        type: 'fire',
        team: [218, 322, 324],
        badge: badge('do Calor', 'Heat'),
      },
      {
        name: 'Norman',
        type: 'normal',
        team: [289, 288, 289],
        badge: badge('do Equilíbrio', 'Balance'),
      },
      {
        name: 'Winona',
        type: 'flying',
        team: [277, 279, 227, 334],
        badge: badge('da Pena', 'Feather'),
      },
      {
        name: 'Tate & Liza',
        type: 'psychic',
        team: [337, 338],
        badge: badge('da Mente', 'Mind'),
      },
      {
        name: 'Wallace',
        type: 'water',
        team: [370, 340, 364, 119, 350],
        badge: badge('da Chuva', 'Rain'),
      },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Sidney', type: 'dark', team: [262, 275, 332, 319, 359] },
      { name: 'Phoebe', type: 'ghost', team: [356, 354, 302, 354, 477] },
      { name: 'Glacia', type: 'ice', team: [362, 478, 362, 478, 365] },
      { name: 'Drake', type: 'dragon', team: [334, 330, 230, 330, 373] },
    ],
    champion: { name: 'Steven', team: [227, 344, 306, 346, 348, 376] },
  },
  sinnoh: {
    gyms: [
      { name: 'Roark', type: 'rock', team: [74, 95, 408], badge: badge('do Carvão', 'Coal') },
      {
        name: 'Gardenia',
        type: 'grass',
        team: [387, 421, 407],
        badge: badge('da Floresta', 'Forest'),
      },
      {
        name: 'Maylene',
        type: 'fighting',
        team: [307, 67, 448],
        badge: badge('Paralelepípedo', 'Cobble'),
      },
      {
        name: 'Crasher Wake',
        type: 'water',
        team: [130, 195, 419],
        badge: badge('do Brejo', 'Fen'),
      },
      {
        name: 'Fantina',
        type: 'ghost',
        team: [355, 93, 429],
        badge: badge('da Relíquia', 'Relic'),
      },
      { name: 'Byron', type: 'steel', team: [82, 208, 411], badge: badge('da Mina', 'Mine') },
      {
        name: 'Candice',
        type: 'ice',
        team: [215, 221, 460, 478],
        badge: badge('do Pingente', 'Icicle'),
      },
      {
        name: 'Volkner',
        type: 'electric',
        team: [135, 26, 405, 466],
        badge: badge('do Farol', 'Beacon'),
      },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Aaron', type: 'bug', team: [469, 212, 416, 214, 452] },
      { name: 'Bertha', type: 'ground', team: [340, 472, 76, 464, 450] },
      { name: 'Flint', type: 'fire', team: [229, 136, 78, 392, 467] },
      { name: 'Lucian', type: 'psychic', team: [122, 196, 437, 65, 475] },
    ],
    champion: { name: 'Cynthia', team: [442, 407, 468, 448, 350, 445] },
  },
  unova: {
    gyms: [
      { name: 'Cilan', type: 'grass', team: [506, 511], badge: badge('Trio', 'Trio') },
      { name: 'Lenora', type: 'normal', team: [507, 505], badge: badge('Básica', 'Basic') },
      { name: 'Burgh', type: 'bug', team: [544, 557, 542], badge: badge('Inseto', 'Insect') },
      { name: 'Elesa', type: 'electric', team: [587, 587, 523], badge: badge('do Raio', 'Bolt') },
      { name: 'Clay', type: 'ground', team: [552, 536, 530], badge: badge('do Tremor', 'Quake') },
      { name: 'Skyla', type: 'flying', team: [528, 521, 581], badge: badge('Jato', 'Jet') },
      { name: 'Brycen', type: 'ice', team: [583, 615, 614], badge: badge('do Gelo', 'Freeze') },
      {
        name: 'Drayden',
        type: 'dragon',
        team: [611, 621, 612],
        badge: badge('da Lenda', 'Legend'),
      },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Shauntal', type: 'ghost', team: [563, 593, 623, 609] },
      { name: 'Grimsley', type: 'dark', team: [560, 510, 553, 625] },
      { name: 'Caitlin', type: 'psychic', team: [579, 518, 561, 576] },
      { name: 'Marshal', type: 'fighting', team: [538, 539, 534, 620] },
    ],
    champion: { name: 'Alder', team: [617, 626, 621, 584, 589, 637] },
  },
  kalos: {
    gyms: [
      { name: 'Viola', type: 'bug', team: [283, 666], badge: badge('Inseto', 'Bug') },
      { name: 'Grant', type: 'rock', team: [698, 696], badge: badge('do Penhasco', 'Cliff') },
      {
        name: 'Korrina',
        type: 'fighting',
        team: [619, 67, 701],
        badge: badge('do Estrondo', 'Rumble'),
      },
      { name: 'Ramos', type: 'grass', team: [189, 70, 673], badge: badge('da Planta', 'Plant') },
      {
        name: 'Clemont',
        type: 'electric',
        team: [587, 82, 695],
        badge: badge('da Voltagem', 'Voltage'),
      },
      { name: 'Valerie', type: 'fairy', team: [122, 303, 700], badge: badge('Fada', 'Fairy') },
      {
        name: 'Olympia',
        type: 'psychic',
        team: [561, 199, 678],
        badge: badge('Psíquica', 'Psychic'),
      },
      { name: 'Wulfric', type: 'ice', team: [460, 713, 615], badge: badge('Iceberg', 'Iceberg') },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Malva', type: 'fire', team: [668, 663, 324, 609] },
      { name: 'Siebold', type: 'water', team: [693, 121, 130, 689] },
      { name: 'Wikstrom', type: 'steel', team: [707, 476, 681, 212] },
      { name: 'Drasna', type: 'dragon', team: [691, 334, 715, 621] },
    ],
    champion: { name: 'Diantha', team: [701, 699, 697, 706, 711, 282] },
  },
  alola: {
    gyms: [
      {
        name: 'Ilima',
        type: 'normal',
        team: [734, 735],
        badge: localized('Normalium Z', 'Normalium Z'),
      },
      {
        name: 'Hala',
        type: 'fighting',
        team: [66, 296, 739],
        badge: localized('Fightinium Z', 'Fightinium Z'),
      },
      {
        name: 'Lana',
        type: 'water',
        team: [751, 284, 752],
        badge: localized('Waterium Z', 'Waterium Z'),
      },
      { name: 'Kiawe', type: 'fire', team: [758, 105], badge: localized('Firium Z', 'Firium Z') },
      {
        name: 'Mallow',
        type: 'grass',
        team: [764, 352, 754],
        badge: localized('Grassium Z', 'Grassium Z'),
      },
      {
        name: 'Sophocles',
        type: 'electric',
        team: [777, 737, 738],
        badge: localized('Electrium Z', 'Electrium Z'),
      },
      {
        name: 'Nanu',
        type: 'dark',
        team: [302, 552, 53],
        badge: localized('Darkinium Z', 'Darkinium Z'),
      },
      {
        name: 'Hapu',
        type: 'ground',
        team: [51, 423, 330, 750],
        badge: localized('Groundium Z', 'Groundium Z'),
      },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Molayne', type: 'steel', team: [707, 625, 462, 376, 51] },
      { name: 'Olivia', type: 'rock', team: [348, 346, 526, 476, 745] },
      { name: 'Acerola', type: 'ghost', team: [302, 426, 781, 478, 770] },
      { name: 'Kahili', type: 'flying', team: [628, 701, 741, 630, 733] },
    ],
    champion: { name: 'Hau', team: [26, 136, 128, 715, 740, 730] },
  },
  galar: {
    gyms: [
      { name: 'Milo', type: 'grass', team: [829, 830], badge: badge('Planta', 'Grass') },
      { name: 'Nessa', type: 'water', team: [118, 846, 834], badge: badge('Água', 'Water') },
      { name: 'Kabu', type: 'fire', team: [38, 59, 851], badge: badge('Fogo', 'Fire') },
      {
        name: 'Bea',
        type: 'fighting',
        team: [237, 675, 865, 68],
        badge: badge('Lutador', 'Fighting'),
      },
      { name: 'Opal', type: 'fairy', team: [110, 303, 468, 869], badge: badge('Fada', 'Fairy') },
      { name: 'Gordie', type: 'rock', team: [689, 213, 874, 839], badge: badge('Pedra', 'Rock') },
      { name: 'Piers', type: 'dark', team: [560, 687, 435, 862], badge: badge('Sombrio', 'Dark') },
      {
        name: 'Raihan',
        type: 'dragon',
        team: [526, 330, 844, 884],
        badge: badge('Dragão', 'Dragon'),
      },
    ],
    eliteTitle: localized('Torneio dos Campeões', 'Champion Cup'),
    elite: [
      { name: 'Marnie', type: 'dark', team: [510, 454, 560, 877, 861] },
      { name: 'Bede', type: 'fairy', team: [303, 282, 78, 858] },
      { name: 'Hop', type: 'normal', team: [832, 823, 871, 143, 812] },
      { name: 'Raihan', type: 'dragon', team: [324, 706, 776, 330, 884] },
    ],
    champion: { name: 'Leon', team: [681, 887, 612, 464, 812, 6] },
  },
  paldea: {
    gyms: [
      { name: 'Katy', type: 'bug', team: [919, 917, 216], badge: badge('Inseto', 'Bug') },
      { name: 'Brassius', type: 'grass', team: [548, 928, 185], badge: badge('Planta', 'Grass') },
      {
        name: 'Iono',
        type: 'electric',
        team: [940, 939, 404, 429],
        badge: badge('Elétrica', 'Electric'),
      },
      { name: 'Kofu', type: 'water', team: [976, 961, 740], badge: badge('Água', 'Water') },
      { name: 'Larry', type: 'normal', team: [775, 982, 398], badge: badge('Normal', 'Normal') },
      {
        name: 'Ryme',
        type: 'ghost',
        team: [354, 778, 972, 849],
        badge: badge('Fantasma', 'Ghost'),
      },
      {
        name: 'Tulip',
        type: 'psychic',
        team: [981, 282, 956, 671],
        badge: badge('Psíquica', 'Psychic'),
      },
      { name: 'Grusha', type: 'ice', team: [873, 614, 975, 334], badge: badge('Gelo', 'Ice') },
    ],
    eliteTitle: ELITE,
    elite: [
      { name: 'Rika', type: 'ground', team: [340, 323, 232, 51, 980] },
      { name: 'Poppy', type: 'steel', team: [879, 462, 437, 823, 959] },
      { name: 'Larry', type: 'flying', team: [357, 741, 334, 398, 973] },
      { name: 'Hassel', type: 'dragon', team: [715, 612, 691, 841, 998] },
    ],
    champion: { name: 'Geeta', team: [956, 673, 976, 713, 983, 970] },
  },
  // Magnara, the "mega region" (hard mode): one gym per type with badges of its own (drawn for
  // the site, in public/games/insignias), and a league of
  // characters from every generation.
  nacional: {
    gyms: [
      {
        name: 'Whitney',
        type: 'normal',
        team: [36, 128, 241],
        badge: badge('Meridiano', 'Meridian'),
      },
      { name: 'Falkner', type: 'flying', team: [22, 279, 18], badge: badge('Corrente', 'Current') },
      { name: 'Bugsy', type: 'bug', team: [123, 214, 212], badge: badge('Quitina', 'Chitin') },
      { name: 'Brock', type: 'rock', team: [76, 139, 95], badge: badge('Monólito', 'Monolith') },
      { name: 'Erika', type: 'grass', team: [114, 71, 45], badge: badge('Dossel', 'Canopy') },
      { name: 'Misty', type: 'water', team: [119, 131, 121], badge: badge('Maré', 'Tide') },
      {
        name: 'Lt. Surge',
        type: 'electric',
        team: [101, 125, 26],
        badge: badge('Fulgor', 'Gleam'),
      },
      { name: 'Koga', type: 'poison', team: [89, 169, 110], badge: badge('Miasma', 'Miasma') },
      { name: 'Valerie', type: 'fairy', team: [303, 122, 700], badge: badge('Prisma', 'Prism') },
      { name: 'Chuck', type: 'fighting', team: [57, 106, 62], badge: badge('Ímpeto', 'Impetus') },
      { name: 'Clay', type: 'ground', team: [552, 536, 530], badge: badge('Estrato', 'Stratum') },
      { name: 'Blaine', type: 'fire', team: [77, 126, 59], badge: badge('Braseiro', 'Brazier') },
      { name: 'Jasmine', type: 'steel', team: [82, 205, 208], badge: badge('Rebite', 'Rivet') },
      { name: 'Morty', type: 'ghost', team: [93, 429, 94], badge: badge('Véu', 'Veil') },
      { name: 'Piers', type: 'dark', team: [560, 435, 862], badge: badge('Eclipse', 'Eclipse') },
      { name: 'Pryce', type: 'ice', team: [87, 91, 473], badge: badge('Geada', 'Frost') },
      { name: 'Sabrina', type: 'psychic', team: [122, 196, 65], badge: badge('Órbita', 'Orbit') },
      { name: 'Clair', type: 'dragon', team: [148, 330, 230], badge: badge('Esporão', 'Spur') },
    ],
    eliteTitle: localized('Liga das Lendas', 'Legends League'),
    elite: [
      { name: 'Steven', type: 'steel', team: [227, 344, 346, 348, 306, 376] },
      { name: 'Lance', type: 'dragon', team: [130, 142, 6, 149, 149, 149] },
      { name: 'Cynthia', type: 'dragon', team: [442, 407, 468, 448, 350, 445] },
      { name: 'Leon', type: 'fire', team: [681, 887, 612, 537, 464, 6] },
    ],
    // As in Gold/Silver: Blue is the champion, and Red waits on Mt. Silver.
    champion: { name: 'Blue', team: [65, 112, 130, 103, 59, 18] },
    master: { name: 'Red', team: [196, 143, 3, 6, 9, 25] },
  },
};
