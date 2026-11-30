/*
 * Link preview for shared Team Builder links, used by the Cloudflare Pages functions in
 * functions/ (they run before the static site, so chat apps that do not run JavaScript still
 * see "Veja meu time" and the team's sprites in a row). No app imports: this file is bundled
 * on its own.
 */
import { createImage, drawScaled, fillRect, visibleBox, type Image } from './png';
import type { readTeamText } from './team-code';

export interface PreviewMember {
  name: string;
  dexId: number;
}
type Team = NonNullable<ReturnType<typeof readTeamText>>;
type GetJson = (path: string) => Promise<unknown>;

const toID = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '');
const words = (text: string) =>
  text
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');

interface ChampionsData {
  pokemon: { id: string; name: string; dexId: number; base?: string; stone?: string }[];
}
interface CatalogData {
  entries: { id: number; name: string; category: string }[];
}

type ChampionsMaps = { byId: Map<string, PreviewMember>; byStone: Map<string, PreviewMember> };
let champions: Promise<ChampionsMaps> | undefined;
let casual: Promise<Map<string, PreviewMember>> | undefined;

/** Names and sprite IDs of the members, in team order; unknown species are skipped. */
export async function teamMembers(team: Team, getJson: GetJson): Promise<PreviewMember[]> {
  if (team.mode === 'competitive') {
    champions ??= (getJson('/data/teambuilder/champions.json') as Promise<ChampionsData>).then(
      (d) => ({
        byId: new Map(d.pokemon.map((p) => [p.id, { name: p.name, dexId: p.dexId }])),
        // A member holding its Mega Stone battles (and is shown) as the Mega.
        byStone: new Map(
          d.pokemon
            .filter((p) => p.base && p.stone)
            .map((p) => [`${p.base}|${p.stone}`, { name: p.name, dexId: p.dexId }]),
        ),
      }),
    );
    const { byId, byStone } = await champions;
    return team.members.flatMap((m) => {
      const found = byStone.get(`${m.species}|${m.item}`) ?? byId.get(m.species);
      return found ? [found] : [];
    });
  }
  casual ??= (getJson('/data/catalog.json') as Promise<CatalogData>).then(
    (d) =>
      new Map(
        d.entries
          .filter((e) => e.category === 'base' || e.category === 'regional')
          .map((e) => [toID(e.name), { name: words(e.name), dexId: e.id }]),
      ),
  );
  const byId = await casual;
  return team.members.flatMap((m) => {
    const found = byId.get(m.species);
    return found ? [found] : [];
  });
}

export function previewText(team: Team, members: PreviewMember[]) {
  const where =
    team.mode === 'competitive'
      ? `Pokémon Champions (${team.format === 'bss' ? 'BSS' : 'VGC'})`
      : 'Pokémon';
  return {
    title: 'Veja meu time no AdibDex',
    description: `${members.map((m) => m.name).join(', ')} — time de ${where} montado no Team Builder da AdibDex.`,
  };
}

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
const SHELL: [number, number, number] = [209, 14, 24];
const SHELL_DARK: [number, number, number] = [123, 16, 22];
const SCREEN: [number, number, number] = [164, 209, 231];
const GRID: [number, number, number] = [180, 220, 238];
const INK: [number, number, number] = [23, 45, 66];
const LINE: [number, number, number] = [58, 96, 128];
const TILE: [number, number, number] = [182, 220, 238];

export const TILE_SIZE = 196;
export const TILE_GAP = 22;
const BORDER = 5;

/** Square outline, dashed for an empty slot (like the Team Builder). */
function drawTile(card: Image, left: number, top: number, empty: boolean) {
  if (!empty) fillRect(card, left, top, TILE_SIZE, TILE_SIZE, TILE);
  const dash = (along: number) => !empty || Math.floor(along / 14) % 2 === 0;
  for (let i = 0; i < TILE_SIZE; i++) {
    if (!dash(i)) continue;
    fillRect(card, left + i, top, 1, BORDER, LINE);
    fillRect(card, left + i, top + TILE_SIZE - BORDER, 1, BORDER, LINE);
    fillRect(card, left, top + i, BORDER, 1, LINE);
    fillRect(card, left + TILE_SIZE - BORDER, top + i, BORDER, 1, LINE);
  }
}

/**
 * The Pokédex look: red shell top and bottom, blue screen with grid and the six team slots
 * as squares (3 × 2), each Pokémon centered in its own; missing members leave dashed slots.
 */
export function drawTeamCard(sprites: Image[]): Image {
  const card = createImage(CARD_WIDTH, CARD_HEIGHT, SCREEN);
  for (let x = 0; x < CARD_WIDTH; x += 28) fillRect(card, x, 0, 1, CARD_HEIGHT, GRID);
  for (let y = 0; y < CARD_HEIGHT; y += 28) fillRect(card, 0, y, CARD_WIDTH, 1, GRID);
  fillRect(card, 0, 0, CARD_WIDTH, 84, SHELL);
  fillRect(card, 0, 78, CARD_WIDTH, 6, SHELL_DARK);
  fillRect(card, 0, 84, CARD_WIDTH, 6, INK);
  fillRect(card, 0, CARD_HEIGHT - 84, CARD_WIDTH, 84, SHELL);
  fillRect(card, 0, CARD_HEIGHT - 90, CARD_WIDTH, 6, INK);
  // Three lights on the shell, like the device header.
  for (const [i, color] of [
    [0, [64, 214, 118]],
    [1, [255, 211, 79]],
    [2, [239, 70, 80]],
  ] as [number, [number, number, number]][]) {
    fillRect(card, CARD_WIDTH - 140 + i * 36, 30, 22, 22, INK);
    fillRect(card, CARD_WIDTH - 137 + i * 36, 33, 16, 16, color);
  }

  const columns = 3;
  const gridWidth = columns * TILE_SIZE + (columns - 1) * TILE_GAP;
  const gridHeight = 2 * TILE_SIZE + TILE_GAP;
  const left0 = Math.floor((CARD_WIDTH - gridWidth) / 2);
  const top0 = 90 + Math.floor((CARD_HEIGHT - 180 - gridHeight) / 2);
  for (let i = 0; i < 6; i++) {
    const left = left0 + (i % columns) * (TILE_SIZE + TILE_GAP);
    const top = top0 + Math.floor(i / columns) * (TILE_SIZE + TILE_GAP);
    const sprite = sprites[i];
    drawTile(card, left, top, !sprite);
    if (!sprite) continue;
    const box = visibleBox(sprite);
    const room = TILE_SIZE - 2 * BORDER - 16;
    // Whole-number scale keeps the pixel art sharp.
    const scale = Math.max(1, Math.min(Math.floor(room / Math.max(box.width, box.height)), 3));
    drawScaled(
      card,
      sprite,
      left + Math.floor((TILE_SIZE - box.width * scale) / 2) - box.x * scale,
      top + Math.floor((TILE_SIZE - box.height * scale) / 2) - box.y * scale,
      scale,
    );
  }
  return card;
}
