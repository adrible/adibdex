/*
 * Link preview for shared Team Builder links, used by the Cloudflare Pages functions in
 * functions/ (they run before the static site, so chat apps that do not run JavaScript still
 * see "Veja meu time" and the team's sprites in a row). No app imports: this file is bundled
 * on its own.
 */
import { createImage, drawScaled, fillRect, visibleBox, type Image } from './png';
import type { readTeamText } from './team-code';
import { pokemonName } from './pokemon-name';

export interface PreviewMember {
  name: string;
  dexId: number;
  /** Drawn with the shiny sprite. */
  shiny?: boolean;
}
type Team = NonNullable<ReturnType<typeof readTeamText>>;
type GetJson = (path: string) => Promise<unknown>;

const toID = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '');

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
      return found ? [{ ...found, ...(m.shiny ? { shiny: true } : {}) }] : [];
    });
  }
  casual ??= (getJson('/data/catalog.json') as Promise<CatalogData>).then(
    (d) =>
      new Map(
        d.entries
          .filter((e) => e.category === 'base' || e.category === 'regional')
          .map((e) => [toID(e.name), { name: pokemonName(e.name), dexId: e.id }]),
      ),
  );
  const byId = await casual;
  return team.members.flatMap((m) => {
    const found = byId.get(m.species);
    return found ? [{ ...found, ...(m.shiny ? { shiny: true } : {}) }] : [];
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

export const TILE_SIZE = 196;
export const TILE_GAP = 22;

const BALL_RED: [number, number, number] = [227, 53, 13];
const BALL_WHITE: [number, number, number] = [246, 246, 240];
const BALL_INK: [number, number, number] = [28, 28, 34];
/** The ball's band rises to the right (positive slope), like a ball tilted in motion. */
const TILT = (20 * Math.PI) / 180;

function blend(card: Image, x: number, y: number, rgb: [number, number, number], alpha: number) {
  if (x < 0 || y < 0 || x >= card.width || y >= card.height || alpha <= 0) return;
  const o = (y * card.width + x) * 4;
  for (let c = 0; c < 3; c++)
    card.data[o + c] = Math.round(rgb[c] * alpha + card.data[o + c] * (1 - alpha));
}

/**
 * A tilted Poké Ball behind each member: red top, white bottom, the black band and the
 * button on a line rising to the right. Empty slots get a faded ball. Edges are smoothed
 * with 4×4 samples per pixel.
 */
function drawBall(card: Image, cx: number, cy: number, r: number, faded: boolean) {
  const band = r * 0.09;
  const outline = r * 0.06;
  const button = r * 0.28;
  const ring = r * 0.12;
  const sin = Math.sin(TILT);
  const cos = Math.cos(TILT);
  // Soft colors: the ball is a background, the Pokémon on it must stand out.
  const opacity = faded ? 0.15 : 0.45;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const tally = new Map<string, { rgb: [number, number, number]; n: number }>();
      let inside = 0;
      for (let sy = 0; sy < 4; sy++)
        for (let sx = 0; sx < 4; sx++) {
          const dx = x + (sx + 0.5) / 4 - cx;
          const dy = y + (sy + 0.5) / 4 - cy;
          const d = Math.hypot(dx, dy);
          if (d > r) continue;
          inside++;
          // Distance across the band (rotated frame): negative above the line.
          const across = dx * sin + dy * cos;
          let rgb: [number, number, number];
          if (d > r - outline) rgb = BALL_INK;
          else if (d < button - ring) rgb = BALL_WHITE;
          else if (d < button) rgb = BALL_INK;
          else if (Math.abs(across) < band) rgb = BALL_INK;
          else rgb = across < 0 ? BALL_RED : BALL_WHITE;
          const key = rgb.join();
          const entry = tally.get(key) ?? { rgb, n: 0 };
          entry.n++;
          tally.set(key, entry);
        }
      if (!inside) continue;
      // Average the samples, then lay them over the screen by how much of the pixel is ball.
      const mix: [number, number, number] = [0, 0, 0];
      for (const { rgb, n } of tally.values())
        for (let c = 0; c < 3; c++) mix[c] += (rgb[c] * n) / inside;
      blend(card, x, y, mix, (inside / 16) * opacity);
    }
}

/**
 * The Pokédex look: red shell top and bottom, blue screen with grid and the six team slots
 * as tilted Poké Balls (3 × 2), each Pokémon centered on its own; missing members leave
 * faded balls.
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
    drawBall(card, left + TILE_SIZE / 2, top + TILE_SIZE / 2, TILE_SIZE / 2 - 2, !sprite);
    if (!sprite) continue;
    const box = visibleBox(sprite);
    const room = TILE_SIZE - 24;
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
