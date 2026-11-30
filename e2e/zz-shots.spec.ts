import { test } from './fixtures';

for (const scheme of ['light', 'dark'] as const)
  test(`shots tb ${scheme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/teambuilder');
    await page.locator('.tb-picker-grid button').first().click();
    await page.waitForTimeout(400);
    await page.screenshot({
      path: info.outputPath(`shot-tb-${scheme}.jpg`),
      fullPage: true,
      type: 'jpeg',
      quality: 45,
    });
    await page.goto('/generation/1');
    await page.waitForTimeout(400);
    await page.screenshot({
      path: info.outputPath(`shot-kanto-${scheme}.jpg`),
      type: 'jpeg',
      quality: 45,
    });
  });
