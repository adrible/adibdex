// Draws the picture of a shared adibdex.com link (public/previa/<image>) from LINK_PREVIEW in
// src/lib/link-preview.ts: the Pokédex casing with the latest big feature on its screen.
// Run by hand when the feature changes (needs internet for the fonts and sprites):
//   npm run preview:image
// In a sandbox without Playwright's own browser, point CHROMIUM_PATH at a Chromium binary.
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import {
  LINK_PREVIEW,
  LINK_PREVIEW_IMAGE_HEIGHT as HEIGHT,
  LINK_PREVIEW_IMAGE_WIDTH as WIDTH,
} from '../src/lib/link-preview.ts';

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const escape = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function linkPreviewHtml(appIcon, { card } = LINK_PREVIEW) {
  const ball = (content, open, extra = '') =>
    `<div class="slot ${open ? 'open' : 'closed'} ${extra}">${content}</div>`;
  const team = card.team
    .map((id) => ball(`<img src="${SPRITES}${id}.png" alt="" />`, true))
    .join('');
  const rivals = card.team.map(() => ball('<span class="mark">?</span>', false)).join('');
  const survivors = card.team
    .map((id, i) =>
      ball(
        `<img src="${SPRITES}${id}.png" alt="" />`,
        true,
        card.fainted?.includes(i) ? 'fainted' : '',
      ),
    )
    .join('');
  const ITEMS = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';
  const BALL_NAMES = {
    quick: 'Quick Ball',
    dusk: 'Dusk Ball',
    ultra: 'Ultra Ball',
    poke: 'Poké Ball',
  };
  const balls = (card.balls ?? [])
    .map(
      ([id, chance]) =>
        `<div class="ball-row"><img src="${ITEMS}${id}-ball.png" alt="" /><span>${escape(BALL_NAMES[id] ?? id)}</span><b>${escape(chance)}</b><i style="--w:${parseFloat(chance.replace(',', '.'))}%"></i></div>`,
    )
    .join('');
  const strips = (card.strips ?? [])
    .map(
      ([name, id]) =>
        `<div class="strip"><img src="${SPRITES}${id}.png" alt="" /><span>${escape(name)}</span><b>›</b></div>`,
    )
    .join('');
  const side =
    card.panel === 'app'
      ? `<div class="app">
      <div class="phone">
        <div class="phone-top"><img src="${appIcon}" alt="" />ADIBDEX</div>
        <div class="phone-screen">
          <div class="search">Buscar na Pokédex</div>
          ${strips}
        </div>
      </div>
      <div class="app-icon"><img src="${appIcon}" alt="" /><span>AdibDex</span></div>
    </div>`
      : card.panel === 'extras'
        ? `<div class="battle">
      <div class="label">SEU NUZLOCKE</div>
      <div class="row">${survivors}</div>
      <div class="label second">CHANCE DE CAPTURA</div>
      <div class="balls">${balls}</div>
    </div>`
        : `<div class="battle">
      <div class="label">SEU TIME</div>
      <div class="row">${team}</div>
      <div class="vs"><i></i><span>6×6</span><i></i></div>
      <div class="row">${rivals}</div>
      <div class="label">CADA TREINADOR</div>
    </div>`;
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8" />
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Chakra+Petch:wght@500;600;700&display=block" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; }
  body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; font-family: 'Chakra Petch', sans-serif; }
  .case {
    position: absolute; inset: 0; padding: 0 28px 28px;
    background: radial-gradient(circle at 18% 0%, #ef4444 0%, #d0102a 45%, #a10d22 100%);
  }
  .case::before, .case::after {
    content: ''; position: absolute; top: -120px; width: 260px; height: 260px; border-radius: 50%;
    border: 26px solid #3a0d12; opacity: 0.55;
  }
  .case::before { left: -120px; }
  .case::after { right: -120px; }
  .top { position: relative; z-index: 1; height: 92px; display: flex; align-items: center; justify-content: space-between; padding: 0 8px; }
  .logo { display: flex; align-items: center; gap: 18px; color: #fff; font-family: 'Press Start 2P'; font-size: 30px; letter-spacing: 2px; text-shadow: 0 3px 0 #5b0b14; }
  .logo .pb { width: 52px; height: 52px; border-radius: 50%; background: linear-gradient(#e11d2e 0 46%, #1b1b22 46% 54%, #fff 54%); border: 4px solid #1b1b22; position: relative; box-shadow: 0 3px 0 #5b0b14; }
  .logo .pb::after { content: ''; position: absolute; inset: 14px; border-radius: 50%; background: #fff; border: 4px solid #1b1b22; }
  .new { background: #facc15; color: #1b1b22; font-family: 'Press Start 2P'; font-size: 20px; padding: 14px 22px 12px; border-radius: 12px; border: 4px solid #1b1b22; box-shadow: 0 5px 0 #5b0b14; transform: rotate(-2deg); }
  .screen {
    position: relative; height: ${HEIGHT - 92 - 28}px; border-radius: 22px; border: 6px solid #1b1b22;
    background-color: #a3cfe6;
    background-image: linear-gradient(rgba(255,255,255,.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.28) 1px, transparent 1px);
    background-size: 28px 28px; padding: 40px 44px; display: flex; gap: 28px; align-items: center;
    box-shadow: inset 0 0 0 4px rgba(255,255,255,.35);
  }
  .info { flex: 1 1 0; color: #0f1b2d; }
  .kicker { display: inline-block; font-weight: 700; font-size: 22px; text-transform: uppercase; letter-spacing: 2px; color: #b3122a; margin-bottom: 14px; }
  h1 { font-size: 60px; line-height: 1; font-weight: 700; }
  .badge { display: inline-block; margin-top: 14px; font-family: 'Press Start 2P'; font-size: 54px; color: #fff; background: linear-gradient(#1d5fa8, #0d3466); padding: 18px 26px 14px; border-radius: 16px; border: 5px solid #8f1022; box-shadow: 0 6px 0 #5b0b14; letter-spacing: 4px; }
  .text { margin-top: 26px; font-size: 27px; line-height: 1.3; font-weight: 600; color: #13263f; max-width: 560px; }
  .cta { margin-top: 26px; display: inline-flex; align-items: center; gap: 12px; font-size: 26px; font-weight: 700; color: #0f1b2d; background: linear-gradient(#d8eef9, #b8ddf0); border: 4px solid #b3122a; border-radius: 14px; padding: 10px 22px; box-shadow: 0 4px 0 rgba(91,11,20,.55); }
  .cta::after { content: '›'; font-size: 34px; line-height: 0.8; color: #b3122a; }
  .battle { width: 470px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .label { font-family: 'Press Start 2P'; font-size: 16px; color: #0f1b2d; letter-spacing: 1px; }
  .row { display: grid; grid-template-columns: repeat(6, 70px); gap: 8px; }
  .slot { width: 70px; height: 70px; border-radius: 50%; border: 4px solid #1b1b22; display: grid; place-items: center; overflow: hidden; position: relative; }
  .slot.open { background: radial-gradient(circle, #ffffff 0 55%, #e6f2f9 56%); }
  .slot.open img { width: 104px; height: 104px; image-rendering: pixelated; }
  .slot.closed { background: linear-gradient(#e11d2e 0 45%, #1b1b22 45% 55%, #f4f4f5 55%); }
  .slot.closed .mark { width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 4px solid #1b1b22; font-size: 0; }
  .vs { display: flex; align-items: center; gap: 14px; margin: 6px 0; }
  .vs span { font-family: 'Press Start 2P'; font-size: 40px; color: #b3122a; text-shadow: 3px 3px 0 #1b1b22; }
  .vs i { width: 120px; height: 4px; background: #1b1b22; border-radius: 2px; opacity: .6; }
  .slot.fainted img { filter: grayscale(1); opacity: .55; }
  .slot.fainted::after { content: '✕'; position: absolute; font-size: 44px; font-weight: 700; color: #b3122a; }
  .label.second { margin-top: 18px; }
  .balls { width: 100%; display: grid; gap: 10px; }
  .ball-row { position: relative; display: grid; grid-template-columns: 44px 1fr auto; align-items: center; gap: 12px; padding: 8px 16px 14px; background: rgba(255,255,255,.55); border: 4px solid #1b1b22; border-radius: 12px; font-size: 24px; font-weight: 700; color: #0f1b2d; overflow: hidden; }
  .ball-row img { width: 44px; height: 44px; image-rendering: pixelated; }
  .ball-row b { font-size: 28px; }
  .ball-row i { position: absolute; left: 0; bottom: 0; height: 6px; width: var(--w); background: #b3122a; }
  .app { position: relative; width: 470px; height: 100%; }
  .phone { position: absolute; right: 0; top: -14px; width: 290px; height: 450px; border-radius: 38px; border: 9px solid #1b1b22; background: #a3cfe6; overflow: hidden; box-shadow: 0 8px 0 rgba(15,27,45,.35); }
  .phone-top { height: 66px; display: flex; align-items: center; gap: 10px; padding: 0 18px; color: #fff; font-family: 'Press Start 2P'; font-size: 16px; background: linear-gradient(100deg, #ef4444, #a10d22); border-bottom: 5px solid #1b1b22; }
  .phone-top img { width: 34px; height: 34px; border-radius: 50%; }
  .phone-screen { display: grid; gap: 8px; padding: 12px; }
  .search { padding: 7px 12px; font-size: 17px; font-weight: 600; color: #13263f; background: linear-gradient(#d8eef9, #b8ddf0); border: 3px solid #8f1022; border-radius: 9px; }
  .strip { height: 53px; display: grid; grid-template-columns: 58px 1fr auto; align-items: center; gap: 8px; padding-right: 12px; border: 3px solid #1b2f4a; border-radius: 6px; font-size: 20px; font-weight: 700; color: #0f1b2d; overflow: hidden; }
  .strip img { width: 72px; height: 72px; margin: -12px -7px; image-rendering: pixelated; }
  .app-icon { position: absolute; left: -8px; top: 120px; width: 170px; display: grid; justify-items: center; gap: 12px; font-size: 30px; font-weight: 700; color: #0f1b2d; }
  .app-icon img { width: 164px; height: 164px; border-radius: 38px; border: 5px solid #1b1b22; box-shadow: 0 8px 0 rgba(15,27,45,.35); }
</style></head>
<body><div class="case">
  <div class="top"><div class="logo"><div class="pb"></div>ADIBDEX</div><div class="new">★ NOVIDADE</div></div>
  <div class="screen">
    <div class="info">
      <div class="kicker">${escape(card.kicker)}</div>
      <h1>${escape(card.name)}</h1>
      <div class="badge">${escape(card.badge).toUpperCase()}</div>
      <p class="text">${escape(card.text)}</p>
      <div class="cta">${escape(card.cta)}</div>
    </div>
    ${side}
  </div>
</div></body></html>`;
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  const icon = await readFile('public/icons/icon-512.png', 'base64');
  await page.setContent(linkPreviewHtml(`data:image/png;base64,${icon}`), {
    waitUntil: 'networkidle',
  });
  await page.evaluate('document.fonts.ready');
  await mkdir('public/previa', { recursive: true });
  const path = `public/previa/${LINK_PREVIEW.image}`;
  await page.screenshot({ path });
  await browser.close();
  console.log(`Saved ${path}`);
}

await main();
