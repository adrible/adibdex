import { test, expect } from './fixtures';

const pages: [string, string][] = [
  ['home', '/'],
  ['kanto', '/generation/1'],
  ['mega', '/mega'],
  ['charizard', '/pokemon/6'],
  ['eevee', '/pokemon/133'],
];

/** Lightness (0–100) of an element's background colour. */
async function backgroundLightness(page: import('@playwright/test').Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const [r, g, b] = getComputedStyle(element)
        .backgroundColor.match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number);
      return ((Math.max(r, g, b) + Math.min(r, g, b)) / 2 / 255) * 100;
    });
}

for (const [width, label] of [
  [1280, 'desktop'],
  [390, 'phone'],
] as const) {
  test.describe(`night mode (${label})`, () => {
    test.use({ viewport: { width, height: 900 }, colorScheme: 'dark' });
    for (const [name, path] of pages) {
      test(`${name} switches the Pokédex screens to the night display`, async ({
        page,
      }, testInfo) => {
        await page.goto(path);
        await expect(page.locator('html')).toHaveClass(/dark/);
        const screen =
          name === 'charizard' || name === 'eevee' ? '.pokedex-screen' : '.home-grid-screen';
        await expect(page.locator(screen).first()).toBeVisible();
        await page.waitForLoadState('networkidle');
        const lightness = await backgroundLightness(page, screen);
        const shot = await page.screenshot({
          fullPage: label === 'phone',
          type: 'jpeg',
          quality: 45,
        });
        await testInfo.attach(`${name}-${label}`, { body: shot, contentType: 'image/jpeg' });
        expect(lightness).toBeLessThan(25);
      });
    }
  });
}

test('the theme button turns the night display on and off', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/generation/1');
  const screen = '.home-grid-screen';
  const shell = () =>
    page
      .locator('.home-device-cap')
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundImage);
  const lightShell = await shell();
  expect(await backgroundLightness(page, screen)).toBeGreaterThan(50);
  await page
    .getByRole('button', { name: /tema|theme|escuro|dark/i })
    .first()
    .click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  expect(await backgroundLightness(page, screen)).toBeLessThan(25);
  // Only the screen goes dark: the red shell stays the same.
  expect(await shell()).toBe(lightShell);
});
