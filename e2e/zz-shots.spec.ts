import { test } from './fixtures';

test('shots tb casual prevo', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/teambuilder');
  await page.getByRole('radio', { name: 'Casual' }).click();
  await page.getByLabel('Jogo').selectOption('scarlet-violet');
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('raichu');
  await page
    .locator('.tb-picker-grid button', { hasText: /^.*Raichu$/ })
    .first()
    .click();
  await page.waitForTimeout(500);
  await page.screenshot({
    path: info.outputPath('shot-casual.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 45,
  });
  await page.getByRole('radio', { name: 'Competitivo' }).click();
  await page.waitForTimeout(800);
  await page.screenshot({
    path: info.outputPath('shot-comp.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 45,
  });
});
