import { test, expect } from './fixtures';

test('Extras: the home strip leads to both tools', async ({ page }) => {
  await page.goto('/');
  await page.locator('a.home-tool-strip[href="/extras/"]').click();
  await expect(page.getByRole('heading', { name: 'Extras', exact: true })).toBeVisible();
  await expect(page.locator('a.gm-hub-card[href="/extras/nuzlocke/"]')).toBeVisible();
  await expect(page.locator('a.gm-hub-card[href="/extras/captura/"]')).toBeVisible();
});

test('Nuzlocke Tracker: logs encounters in the link and sends survivors to the Team Builder', async ({
  page,
}) => {
  await page.goto('/extras/nuzlocke/');
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('red-blue');
  const place = page.locator('.nz-add select');
  await place.selectOption('*starter');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByRole('searchbox').fill('squirtle');
  await page.locator('.gm-guess-list button').first().click();
  await expect(page.locator('.nz-entry').first()).toContainText('Squirtle');

  await place.selectOption('Route 1');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  // Route 1's own encounters come first.
  await page.locator('.nz-met button', { hasText: 'Pidgey' }).click();
  await page.locator('.nz-entry').nth(1).getByRole('radio', { name: 'Na Box' }).click();
  // One encounter per place: Route 1 is taken now.
  await expect(place.locator('option[value="Route 1"]')).toHaveAttribute('disabled', '');

  await place.selectOption('Viridian Forest');
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.locator('.nz-met button', { hasText: 'Caterpie' }).click();
  const before = page.url();
  await page.locator('.nz-entry').nth(2).getByRole('radio', { name: 'Derrotado' }).click();

  await expect(page.locator('.nz-tally')).toContainText('1Vivo1Na Box1Derrotado0Escapou');
  // The run is in the address: reloading it brings everything back.
  await expect(page).not.toHaveURL(before);
  await expect(page).toHaveURL(/\/extras\/nuzlocke\/[tz][\w-]+$/);
  await page.reload();
  await expect(page.locator('.nz-entry')).toHaveCount(3);
  await expect(page.locator('.nz-survivor')).toHaveCount(2);

  await page.getByRole('button', { name: 'Montar time no Team Builder' }).click();
  await expect(page).toHaveURL(/\/teambuilder\/[tz]/);
  await expect(page.locator('.tb-slot-name')).toHaveText(['Squirtle', 'Pidgey']);
});

test('Catch Rate Calculator: one row per ball of the game', async ({ page }) => {
  await page.goto('/extras/captura/');
  const balls = page.locator('.cr-balls li');
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('red-blue');
  await expect(balls).toHaveCount(5);
  await expect(balls.last()).toContainText('Master Ball');
  await expect(balls.last()).toContainText('100%');

  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('heartgold-soulsilver');
  await page.getByRole('searchbox').fill('snorlax');
  await page.locator('.gm-guess-list button').first().click();
  await page.getByRole('spinbutton', { name: 'Nível do Pokémon selvagem' }).fill('70');
  const ultra = balls.filter({ hasText: 'Ultra Ball' }).locator('.cr-ball-chance strong');
  const full = await ultra.textContent();
  await page.getByRole('button', { name: '1 HP (False Swipe)' }).click();
  await page.getByRole('combobox', { name: 'Status' }).selectOption('sleep');
  await expect(ultra).not.toHaveText(full!);
  expect(parseFloat((await ultra.textContent())!.replace(',', '.'))).toBeGreaterThan(
    parseFloat(full!.replace(',', '.')),
  );
  // Past the first turn, night makes the Dusk Ball the best one (Snorlax is slow and heavy).
  await page.getByRole('spinbutton', { name: 'Turno da batalha' }).fill('2');
  await page.getByLabel('À noite ou numa caverna').check();
  await expect(balls.first()).toContainText('Dusk Ball');
});
