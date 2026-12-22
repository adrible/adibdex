import { test, expect } from './fixtures';

test('Guides: the home strip leads to the guides, and each guide to the site’s tools', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sobre a AdibDex' })).toBeVisible();
  await page.locator('a.home-tool-strip[href="/guias/"]').click();
  await expect(page.getByRole('heading', { name: 'Guias de Pokémon' })).toBeVisible();
  await page.locator('a.gm-hub-card[href="/guias/tabela-de-tipos/"]').click();
  await expect(page.locator('.guide-title')).toContainText('Tabela de tipos');
  await expect(page.getByText('Dragão não afeta Fada.')).toBeVisible();
  // A guide picked at the bottom of another guide opens at the top.
  await page.locator('a.gm-hub-card[href="/guias/nuzlocke/"]').click();
  await expect(page.locator('.guide-title')).toContainText('Nuzlocke');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveTitle(/Tabela de tipos Pokémon/);
  await page.locator('.guide-related a[href="/teambuilder/"]').click();
  await expect(page).toHaveURL(/\/teambuilder\/?$/);
});

test('Guides: an unknown guide is not found, and the footer links Guides and Contact', async ({
  page,
}) => {
  await page.goto('/guias/nao-existe/');
  await expect(page.locator('.dex404-page')).toBeVisible();
  await page.goto('/sobre/');
  await page.locator('.footer-links a[href="/contato/"]').click();
  await expect(page.getByRole('heading', { name: 'Contato' })).toBeVisible();
  await expect(page.locator('.footer-links a[href="/guias/"]')).toBeVisible();
});
