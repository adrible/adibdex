import { test, expect } from './fixtures';

const routes = [
  '/',
  '/national',
  '/generation/1',
  '/generation/11',
  '/regional-forms',
  '/mega',
  '/gmax',
  '/pokemon/1',
  '/pokemon/6',
  '/pokemon/25',
  '/pokemon/133',
  '/pokemon/10034',
  '/guias',
  '/guias/mecanicas-de-batalha',
  '/contato',
  '/nao-existe',
];

/** Elements whose right edge passes the viewport, deepest first, for a readable failure. */
async function overflowReport(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const offenders: string[] = [];
    for (const element of Array.from(document.querySelectorAll('body *'))) {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.right <= width + 1) continue;
      // Skip ancestors of another offender: report the element that actually sticks out.
      if (
        Array.from(element.children).some(
          (child) => child.getBoundingClientRect().right > width + 1,
        )
      )
        continue;
      let clipped = false;
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (/(hidden|clip|auto|scroll)/.test(style.overflowX) && parent !== document.body) {
          clipped = parent.getBoundingClientRect().right <= width + 1;
          if (clipped) break;
        }
      }
      if (clipped) continue;
      const name = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}.${String(element.className).trim().replace(/\s+/g, '.')}`;
      offenders.push(`${name.slice(0, 140)} → right ${Math.round(rect.right)}px`);
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      width,
      offenders: offenders.slice(0, 12),
    };
  });
}

for (const width of [320, 390, 820, 1180]) {
  test.describe(`no horizontal overflow at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 }, hasTouch: true, isMobile: true });
    for (const route of routes) {
      test(route, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(400);
        const report = await overflowReport(page);
        expect(
          report.offenders,
          `${route} @${width}px: scrollWidth ${report.scrollWidth}/${report.width}\n${report.offenders.join('\n')}`,
        ).toEqual([]);
        expect(report.scrollWidth).toBeLessThanOrEqual(report.width);
      });
    }
  });
}

test('no horizontal overflow while searching on the home screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Buscar na Pokédex' }).fill('surf');
  await page.waitForTimeout(500);
  const report = await overflowReport(page);
  expect(report.offenders, report.offenders.join('\n')).toEqual([]);
});
