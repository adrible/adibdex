import { test, expect } from './fixtures';

test.use({ locale: 'pt-BR' });

test('team builder picks a Pokémon, fills the ladder set and keeps the team in the link', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/');
  await page.locator('a.home-region-button[href="/teambuilder"]').click();
  await expect(page).toHaveURL(/\/teambuilder$/);
  await expect(page.getByRole('heading', { name: 'Team Builder' })).toBeVisible();

  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('incin');
  await page.locator('.tb-picker-grid button', { hasText: 'Incineroar' }).click();

  await expect(page.getByRole('heading', { name: 'Incineroar', level: 3 })).toBeVisible();
  await expect(page.getByLabel('Habilidade')).toHaveValue('intimidate');
  await expect(page.getByLabel('Golpe 1')).toHaveValue('fakeout');
  await expect(page.locator('.tb-roles .is-on', { hasText: 'Fake Out' })).toBeVisible();
  await expect(page).toHaveURL(/\/teambuilder\/[zt][A-Za-z0-9_-]+$/);
  const shared = page.url();

  // Next slot: suggestions come from ladder teammates.
  await page.locator('.tb-slot--empty').first().click();
  await expect(page.locator('.tb-suggestions li').first()).toBeVisible();
  await page.locator('.tb-suggestions button').first().click();
  await expect(page.locator('.tb-slot:not(.tb-slot--empty)')).toHaveCount(2);
  await expect(page.locator('.tb-defense tbody tr')).toHaveCount(18);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: info.outputPath('teambuilder-1280.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 55,
  });

  // Opening the link restores the team.
  await page.goto(shared);
  await expect(page.locator('.tb-slot:not(.tb-slot--empty)')).toHaveCount(1);
  await expect(page.getByLabel('Golpe 1')).toHaveValue('fakeout');
});

test('team builder fits a phone screen', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/teambuilder');
  await page.locator('.tb-picker-grid button').first().click();
  await expect(page.locator('.tb-editor')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: info.outputPath('teambuilder-390.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 55,
  });
});
