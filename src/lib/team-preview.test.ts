import { decodePng, encodePng, createImage, fillRect } from './png';
import { codeToText, readTeamText, textToCode } from './team-code';
import { CARD_HEIGHT, CARD_WIDTH, drawTeamCard, previewText, teamMembers } from './team-preview';
import { readFileSync } from 'node:fs';

const json = (path: string) =>
  Promise.resolve(JSON.parse(readFileSync(`public${path}`, 'utf8')) as unknown);

describe('team link preview', () => {
  it('reads a shared code and names the team, Megas included', async () => {
    const code = await textToCode(
      '1~vgc~incineroar,sitrusberry,intimidate,careful,fakeout,32.0.0.0.32.2~charizard,charizarditey,blaze,timid,,0.0.0.32.2.32',
    );
    const team = readTeamText((await codeToText(code))!)!;
    const members = await teamMembers(team, json);
    expect(members.map((m) => m.name)).toEqual(['Incineroar', 'Charizard Mega Y']);
    const { title, description } = previewText(team, members);
    expect(title).toBe('Veja meu time no AdibDex');
    expect(description).toContain('Incineroar, Charizard Mega Y');
    expect(description).toContain('VGC');
  });

  it('names casual teams from the catalog', async () => {
    const team = readTeamText('c~scarlet-violet~garchomp,,roughskin,,earthquake,~raichualola')!;
    expect((await teamMembers(team, json)).map((m) => m.name)).toEqual([
      'Garchomp',
      'Raichu Alola',
    ]);
  });

  it('writes and reads PNGs and draws each member in a square slot', async () => {
    const sprite = createImage(8, 8, [0, 0, 0]);
    sprite.data.fill(0);
    fillRect(sprite, 2, 2, 4, 4, [255, 0, 0]);
    // fillRect does not touch alpha: make the square opaque.
    for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) sprite.data[(y * 8 + x) * 4 + 3] = 255;
    const card = drawTeamCard([sprite, sprite]);
    expect([card.width, card.height]).toEqual([CARD_WIDTH, CARD_HEIGHT]);
    const decoded = await decodePng(await encodePng(card));
    expect(decoded.width).toBe(CARD_WIDTH);
    const reds = [];
    for (let i = 0; i < decoded.data.length; i += 4)
      if (decoded.data[i] === 255 && decoded.data[i + 1] === 0) reds.push(i);
    // Two sprites, each a 4×4 square scaled ×3 inside its own slot.
    expect(reds.length).toBe(2 * 12 * 12);
  });
});
