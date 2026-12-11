import { test, expect } from './fixtures';

test.use({ locale: 'pt-BR' });

test('team builder picks a Pokémon, fills the ladder set and keeps the team in the link', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/');
  await page.locator('a.home-tool-strip[href="/teambuilder/"]').click();
  await expect(page).toHaveURL(/\/teambuilder\/$/);
  await expect(page.getByRole('heading', { name: 'Team Builder', exact: true })).toBeVisible();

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

test('casual mode works for any game and keeps the team when switching modes', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/teambuilder');
  await expect(page.getByRole('combobox', { name: 'Jogo' })).toBeDisabled();
  await page.getByRole('radio', { name: 'Casual' }).click();
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('scarlet-violet');
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('garchomp');
  await page.locator('.tb-picker-grid button', { hasText: 'Garchomp' }).click();
  await expect(page.getByLabel('Natureza (Stat Alignment)')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Atributos base' })).toBeVisible();
  await page.getByLabel('Golpe 1').selectOption('earthquake');
  await page.getByRole('list', { name: 'Golpes sugeridos' }).getByRole('button').first().click();
  await expect(page.getByLabel('Golpe 2')).not.toHaveValue('');
  await page.getByRole('list', { name: 'Itens sugeridos' }).getByRole('button').first().click();
  await expect(page.getByLabel('Item')).not.toHaveValue('');
  await expect(page).toHaveURL(/\/teambuilder\/[zt][A-Za-z0-9_-]+$/);
  await page.locator('.tb-slot--empty').first().click();
  await expect(page.locator('.tb-suggestions li').first()).toBeVisible();
  await page.screenshot({
    path: info.outputPath('teambuilder-casual.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 55,
  });

  await page.getByRole('radio', { name: 'Competitivo' }).click();
  await expect(page.locator('.tb-slot:not(.tb-slot--empty)')).toHaveCount(1);
  await expect(page.locator('.tb-slot-name').first()).toHaveText('Garchomp');

  await page.getByRole('link', { name: 'Início' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('team builder remembers the last team on this device', async ({ page }) => {
  await page.goto('/teambuilder');
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('incin');
  await page.locator('.tb-picker-grid button', { hasText: 'Incineroar' }).click();
  await expect(page).toHaveURL(/\/teambuilder\/[zt]/);
  await page
    .getByRole('list', { name: 'Distribuições sugeridas' })
    .getByRole('button')
    .last()
    .click();
  await expect(page.getByLabel('Stat Points PS', { exact: true })).toHaveValue('32');
  await page.getByRole('link', { name: 'Início' }).click();
  await page.locator('a.home-tool-strip[href="/teambuilder/"]').click();
  await expect(page.locator('.tb-slot-name').first()).toHaveText('Incineroar');
  await page.getByRole('button', { name: 'Recomeçar' }).click();
  await page.getByRole('link', { name: 'Início' }).click();
  await page.locator('a.home-tool-strip[href="/teambuilder/"]').click();
  await expect(page.locator('.tb-slot:not(.tb-slot--empty)')).toHaveCount(0);
});

test('picks a Mega with its stone locked, a shiny sprite and exports to Showdown', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/teambuilder');
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('charizard');
  await page
    .locator('.tb-picker-grid button', { hasText: /^Charizard/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Charizard', level: 3 })).toBeVisible();
  const field = (name: string) =>
    page
      .locator('.tb-fields label')
      .filter({ has: page.locator('> span', { hasText: new RegExp(`^${name}$`) }) })
      .locator('select');
  const form = field('Forma');
  const item = field('Item');

  // The Mega form sets its stone and locks the item.
  await form.selectOption('charizardmegay');
  await expect(page.getByRole('heading', { name: 'Mega Charizard Y', level: 3 })).toBeVisible();
  await expect(item).toBeDisabled();
  await expect(item).toHaveValue('charizarditey');

  await page.getByRole('button', { name: 'Shiny', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Shiny', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.tb-slot img').first()).toHaveAttribute('src', /\/shiny\/10035\.png$/);

  await page.getByRole('button', { name: 'Exportar para o Showdown' }).click();
  const text = page.getByLabel('Time no formato do Showdown');
  await expect(text).toHaveValue(/^Charizard @ Charizardite Y\n/);
  await expect(text).toHaveValue(/\nShiny: Yes\n/);
  await page.screenshot({
    path: info.outputPath('teambuilder-mega-shiny-export.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 55,
  });

  // Back to the regular form frees the item; the shiny stays in the link.
  await form.selectOption('');
  await expect(item).toBeEnabled();
  await expect(item).toHaveValue('');
  await page.goto(page.url());
  await expect(page.getByRole('button', { name: 'Shiny', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('shows the game’s mechanics and exclusives: Z-Moves, Dynamax, Tera', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/teambuilder');
  await page.getByRole('radio', { name: 'Casual' }).click();
  const field = (name: string) =>
    page
      .locator('.tb-fields label')
      .filter({ has: page.locator('> span', { hasText: new RegExp(`^${name}$`) }) })
      .locator('select');

  // Sun/Moon: Z-Crystals and the Sun exclusives.
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('sun-moon');
  const panel = page.getByRole('region', { name: /Neste jogo: Sun \/ Moon/ });
  await expect(panel).toContainText('Movimentos Z');
  await expect(panel).toContainText('Exclusivos de versão');
  await page.getByRole('radio', { name: 'Só em Sun' }).click();
  const tile = page.locator('.tb-picker-grid button', { hasText: 'Alolan Vulpix' });
  await expect(
    tile.or(page.locator('.tb-picker-grid button', { hasText: 'Vulpix' })).first(),
  ).toContainText('Só em Sun');
  await page.getByRole('radio', { name: 'Todos' }).click();
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('decidueye');
  await page.locator('.tb-picker-grid button', { hasText: 'Decidueye' }).first().click();
  await page.getByLabel('Golpe 1').selectOption('spiritshackle');
  await field('Item').selectOption('decidiumz');
  await expect(page.locator('.tb-fields')).toContainText('Spirit Shackle vira Sinister Arrow Raid');

  // Sword/Shield: Gigantamax and Max Moves.
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('sword-shield');
  await expect(page.getByRole('region', { name: /Neste jogo: Sword \/ Shield/ })).toContainText(
    'Dynamax e Gigantamax',
  );
  // Decidueye is not in Sword/Shield, so the team starts empty there.
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('charizard');
  await page
    .locator('.tb-picker-grid button', { hasText: /^Charizard/ })
    .first()
    .click();
  await page.getByLabel('Golpe 1').selectOption('flamethrower');
  await expect(page.locator('.tb-moves')).toContainText('Dynamax: Max Flare');
  await page.getByRole('button', { name: 'Gigantamax' }).click();
  await expect(page.locator('.tb-moves')).toContainText('Dynamax: G-Max Wildfire');

  // Scarlet/Violet: Tera Type, kept in the Showdown text.
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('scarlet-violet');
  await page.locator('.tb-slot').first().click();
  await field('Tipo Tera').selectOption('Dragon');
  await expect(page.locator('.tb-slot').first()).toContainText('Tera Dragão');
  await page.getByRole('button', { name: 'Exportar para o Showdown' }).click();
  await expect(page.getByLabel('Time no formato do Showdown')).toHaveValue(/\nTera Type: Dragon\n/);
  await page.screenshot({
    path: info.outputPath('teambuilder-mechanics.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 55,
  });
});

test('takes a team to the Minecraft mods: Cobblemon commands and Pixelmon', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/teambuilder');
  await page.getByRole('radio', { name: 'Casual' }).click();
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('cobblemon');
  const panel = page.getByRole('region', { name: /Neste jogo: Cobblemon/ });
  await expect(panel).toContainText('Pokémon no Cobblemon');
  await expect(panel).toContainText(/\d+ de 1025 Pokémon/);
  await expect(panel).toContainText('Levar ao Minecraft');
  await expect(panel).not.toContainText('Mega Evolução Um Pokémon');

  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('vulpix');
  await page.locator('.tb-picker-grid button', { hasText: 'Vulpix Alola' }).first().click();
  await page.getByLabel('Golpe 1').selectOption('powdersnow');
  await page.getByRole('button', { name: 'Exportar para o Cobblemon' }).click();
  const commands = page.getByLabel('Comandos do Cobblemon');
  await expect(commands).toHaveValue(/^\/pokegive vulpix alolan level=50 .*moves=powdersnow/);
  await page.screenshot({
    path: info.outputPath('teambuilder-cobblemon.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 55,
  });

  // Pixelmon has every mechanic and takes the Showdown text.
  await page.getByRole('combobox', { name: 'Jogo' }).selectOption('pixelmon');
  const pixelmon = page.getByRole('region', { name: /Neste jogo: Pixelmon/ });
  await expect(pixelmon).toContainText('Todos os 1025 Pokémon');
  await expect(pixelmon).toContainText('Terastalização');
  // The export panel stays open and turns into the Showdown text.
  await expect(page.getByRole('button', { name: 'Exportar para o Pixelmon' })).toBeVisible();
  await expect(page.getByLabel('Time no formato do Showdown')).toHaveValue(/^Vulpix-Alola/);
});
