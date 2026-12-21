import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

/*
 * Site rule: every text fits inside its own box (tile, block, card, badge, button), with no
 * spill and no cut, on phones and computers, in Portuguese and English. A text node counts as
 * out when it passes the nearest ancestor with a border, a background or a clip.
 */
/** Every text must stay inside the box (border, background or clip) that holds it. */
async function report(page: Page) {
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((r) => setTimeout(r, 300));
    window.scrollTo(0, 0);
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  });
  return page.evaluate(() => {
    const isBox = (el: Element) => {
      const s = getComputedStyle(el);
      if (s.display === 'contents') return false;
      const border =
        parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth) > 0 &&
        s.borderLeftStyle !== 'none' &&
        !/rgba\(0, 0, 0, 0\)|transparent/.test(s.borderLeftColor);
      const bg =
        !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none';
      const clip = /(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflowY);
      const control = /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
      return border || bg || clip || control;
    };
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}.${String(el.getAttribute('class') ?? '')
        .trim()
        .replace(/\s+/g, '.')}`.slice(0, 90);
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const parent = node.parentElement;
      if (!text || !parent) continue;
      const ps = getComputedStyle(parent);
      if (
        ps.visibility === 'hidden' ||
        parent.closest('[hidden],script,style,noscript,.sr-only') ||
        (parent.closest('details:not([open])') && !parent.closest('summary'))
      )
        continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0);
      if (!rects.length) continue;
      let box: Element | null = parent;
      while (box && !isBox(box)) box = box.parentElement;
      if (!box || box === document.body || box === document.documentElement) continue;
      const b = box.getBoundingClientRect();
      if (b.width === 0) continue;
      // A scroller (like the Madness bracket on phones) shows the rest by scrolling.
      if (box !== parent && /(auto|scroll)/.test(getComputedStyle(box).overflowX)) continue;
      const bs = getComputedStyle(box);
      const left = b.left + parseFloat(bs.borderLeftWidth) - 1;
      const right = b.right - parseFloat(bs.borderRightWidth) + 1;
      const top = b.top + parseFloat(bs.borderTopWidth) - 1;
      const bottom = b.bottom - parseFloat(bs.borderBottomWidth) + 1;
      const bad = rects.some(
        (r) => r.left < left || r.right > right || r.top < top || r.bottom > bottom,
      );
      // Text cut by a clipping ancestor (ellipsis, overflow hidden) also counts.
      let cut = false;
      for (let el: Element | null = parent; el && el !== box; el = el.parentElement) {
        const s = getComputedStyle(el);
        if (!/(hidden|clip)/.test(s.overflowX + s.overflowY)) continue;
        const c = el.getBoundingClientRect();
        if (rects.some((r) => r.left < c.left - 1 || r.right > c.right + 1)) cut = true;
      }
      if (bad || cut)
        out.push(
          `${cut ? 'CUT ' : 'OUT '}"${text.slice(0, 40)}" in ${describe(parent)} box ${describe(box)} (${Math.round(b.width)}px)`,
        );
    }
    return Array.from(new Set(out));
  });
}

// A Nuzlocke run with every status, a nickname and a long place name.
const NUZLOCKE_RUN =
  'tbjF-c3dvcmQtc2hpZWxkfipzdGFydGVyLDgxMyxhLFB5cm9-Um91dGUgMSw4MTksYixFc3F1aWxvfk1vdG9zdG9rZSBSaXZlcmJhbmssMTAxNzQsZCx-R2FsYXIgTWluZSBOby4gMiwwLG0sfk1heCBEZW5zIGluIHRoZSBHYWxhciBXaWxkIEFyZWEsMCxhLA';
const routes = [
  '/',
  '/jogos',
  '/jogos/sudomon',
  '/jogos/tic-poke-toe',
  '/jogos/mestre-pokemon',
  '/extras',
  '/extras/captura',
  `/extras/nuzlocke/${NUZLOCKE_RUN}`,
];
const days = [10, 11, 12, 13, 14].map((d) => new Date(Date.UTC(2026, 11, d, 15)));

for (const locale of ['pt-BR', 'en-US']) {
  for (const width of [360, 1280]) {
    test.describe(`texts fit their boxes (${locale}, ${width}px)`, () => {
      test.use({ locale, viewport: { width, height: 900 } });

      test('pages', async ({ page }) => {
        for (const route of routes) {
          await page.goto(route);
          await page.waitForLoadState('networkidle');
          expect(await report(page), route).toEqual([]);
        }
      });

      test('Sudomon condition blocks on several days', async ({ page }) => {
        test.setTimeout(60000);
        for (const day of days) {
          await page.clock.setFixedTime(day);
          await page.goto('/jogos/sudomon');
          for (const mode of [/^Normal$/, /^(Difícil|Hard)$/]) {
            await page.getByRole('radio', { name: mode }).click();
            expect(await report(page), `${day.toISOString()} ${mode}`).toEqual([]);
          }
        }
      });

      test('Team Builder game mechanics and exclusives', async ({ page }) => {
        test.setTimeout(60000);
        await page.goto('/teambuilder');
        await page.getByRole('radio', { name: 'Casual' }).click();
        for (const [game, pick] of [
          ['sun-moon', 'decidueye'],
          ['sword-shield', 'charizard'],
          ['scarlet-violet', 'tauros'],
          ['lets-go-pikachu-lets-go-eevee', 'vulpix'],
          ['cobblemon', 'vulpix'],
          ['pixelmon', 'charizard'],
        ]) {
          await page.getByRole('combobox', { name: /^(Jogo|Game)$/ }).selectOption(game);
          await expect(page.locator('.tb-game')).toBeVisible();
          // A filter of exclusives and the tagged tiles.
          await page.locator('.tb-filters button').nth(1).click();
          expect(await report(page), `${game} picker`).toEqual([]);
          await page.locator('.tb-filters button').first().click();
          await page.getByRole('searchbox').fill(pick);
          await page.locator('.tb-picker-grid button').first().click();
          await expect(page.locator('.tb-editor')).toBeVisible();
          expect(await report(page), `${game} editor`).toEqual([]);
          // The export panel and its note (Cobblemon commands, Pixelmon's editor).
          await page.locator('[aria-controls="tb-export"]').click();
          await expect(page.locator('#tb-export')).toBeVisible();
          expect(await report(page), `${game} export`).toEqual([]);
          await page.locator('[aria-controls="tb-export"]').click();
          await page.getByRole('button', { name: /^(Recomeçar|Start over)$/ }).click();
        }
      });

      test('Compare tray and sheet', async ({ page }) => {
        await page.goto('/national');
        await page.getByRole('button', { name: /^(Comparar|Compare)$/ }).click();
        for (const id of [6, 9, 3, 25]) await page.locator(`a[href="/pokemon/${id}/"]`).click();
        expect(await report(page), 'tray').toEqual([]);
        await page.locator('.compare-open').click();
        await expect(page.locator('.compare-radar')).toBeVisible();
        expect(await report(page), 'sheet').toEqual([]);
      });

      test('Dailymon clue tiles', async ({ page }) => {
        await page.goto('/jogos/dailymon');
        const input = page.getByRole('searchbox').first();
        for (const name of ['crabominable', 'leafeon', 'eevee', 'raichu']) {
          if (await page.locator('.gm-result').isVisible()) break;
          await input.fill(name);
          await input.press('Enter');
        }
        await expect(page.locator('.gm-clue').first()).toBeVisible();
        expect(await report(page)).toEqual([]);
      });
    });
  }
}
