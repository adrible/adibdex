import { test, expect } from './fixtures';

test('compare mode picks up to 4 Pokémon, blocks the fifth and compares them', async ({ page }) => {
  await page.goto('/national');
  await page.getByRole('button', { name: /^(Comparar|Compare)$/ }).click();
  for (const id of [6, 9, 3, 25]) await page.locator(`a[href="/pokemon/${id}/"]`).click();
  // Picking does not open the Pokémon page.
  await expect(page).toHaveURL(/\/national\/?$/);
  const tray = page.getByRole('region', { name: /comparar|compare/i });
  await expect(tray.getByRole('button', { name: /^(Tirar|Remove)/ })).toHaveCount(4);

  const fifth = page.locator('a[href="/pokemon/1/"]');
  await expect(fifth).toHaveAttribute('aria-disabled', 'true');
  await fifth.click({ force: true });
  await expect(tray.getByRole('button', { name: /^(Tirar|Remove)/ })).toHaveCount(4);
  await expect(page).toHaveURL(/\/national\/?$/);

  await tray.getByRole('button', { name: /^(Comparar|Compare)$/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('img', { name: /hexágono|hexagon/i })).toBeVisible();
  await expect(sheet.locator('.compare-radar-shape')).toHaveCount(4);
  await expect(sheet.locator('.compare-total')).toContainText('534');
  await expect(sheet.locator('.compare-edges li').first()).toContainText('×2');

  // The sheet closes from its last button too (the X can hide behind phone toolbars).
  await sheet.getByRole('button', { name: /^(Fechar comparação|Close comparison)$/ }).click();
  await expect(sheet).toBeHidden();

  // Freeing a slot allows a new pick.
  await tray.getByRole('button', { name: /Pikachu/ }).click();
  await expect(fifth).not.toHaveAttribute('aria-disabled', 'true');
  await fifth.click();
  await expect(tray.getByRole('button', { name: /Bulbasaur/ })).toBeVisible();
});

test('the selection carries over to another list', async ({ page }) => {
  await page.goto('/national');
  await page.getByRole('button', { name: /^(Comparar|Compare)$/ }).click();
  await page.locator('a[href="/pokemon/6/"]').click();
  await page.goto('/mega');
  const tray = page.getByRole('region', { name: /comparar|compare/i });
  await expect(tray.getByRole('button', { name: /Charizard/ })).toBeVisible();
});
