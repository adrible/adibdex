import { test, expect } from './fixtures';

test.use({ locale: 'pt-BR' });

test('daily games: hub, Sudomon guesses and answers', async ({ page }) => {
  await page.goto('/');
  await page.locator('a.home-tool-strip[href="/jogos/"]').click();
  await expect(page).toHaveURL(/\/jogos\/$/);
  await expect(page.getByRole('heading', { name: 'Jogos diários' })).toBeVisible();
  await page.getByRole('link', { name: /^Sudomon/ }).click();
  await expect(page.getByRole('heading', { name: 'Sudomon', exact: true })).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(9);
  // The rules are on the page, for players and for search engines.
  await expect(page.getByRole('heading', { name: 'Como jogar o Sudomon' })).toBeVisible();

  await page.getByRole('gridcell').first().click();
  await page.getByRole('searchbox', { name: 'Nome do Pokémon' }).fill('a');
  await page.locator('.gm-guess-list button').first().click();
  await expect(page.locator('.gm-counters')).toContainText('Palpites: 8');

  await page.getByRole('button', { name: 'Encerrar e ver respostas' }).click();
  await expect(page.locator('.gm-result')).toBeVisible();
  await page.getByRole('gridcell').nth(4).click();
  await expect(page.locator('.gm-answer-list li').first()).toBeVisible();

  // The day's game is remembered.
  await page.reload();
  await expect(page.locator('.gm-result')).toBeVisible();
  await page.getByRole('radio', { name: 'Difícil' }).click();
  await expect(page.locator('.gm-counters')).toContainText('Palpites: 9');
});

test("Who's that Pokémon: silhouette zooms out", async ({ page }) => {
  await page.goto('/jogos/quem-e-esse-pokemon');
  await expect(page.locator('.gm-zoom')).toHaveText('Zoom 1/5');
  await expect(page.getByRole('radio', { name: 'Pistas' })).toHaveCount(0);
  const input = page.getByRole('searchbox', { name: 'Nome do Pokémon' });
  for (const name of ['zubat', 'unown', 'smeargle', 'luvdisc', 'spinda']) {
    if (await page.locator('.gm-result').isVisible()) break;
    await input.fill(name);
    await input.press('Enter');
  }
  await expect(page.locator('.gm-result')).toBeVisible();
  await expect(page.locator('.gm-silhouette img')).toHaveClass(/is-revealed/);
});

test('Dailymon: each guess becomes a row of clues', async ({ page }) => {
  await page.goto('/jogos');
  await page.getByRole('link', { name: /^Dailymon/ }).click();
  await expect(page).toHaveURL(/\/jogos\/dailymon\/$/);
  await expect(page).toHaveTitle('Dailymon, o Pokémon do dia pelas pistas — AdibDex');
  await expect(page.getByRole('heading', { name: 'Dailymon', exact: true })).toBeVisible();
  const input = page.getByRole('searchbox', { name: 'Nome do Pokémon' });
  await input.fill('pikachu');
  await input.press('Enter');
  await expect(page.locator('.gm-clue')).toHaveCount(1);
  await expect(page.locator('.gm-clue-tile')).toHaveCount(8);
  await page.reload();
  await expect(page.locator('.gm-clue')).toHaveCount(1);
});

test('Pokrillion: one question at a time, wrong answers score zero', async ({ page }) => {
  await page.goto('/jogos/pokrillion');
  await expect(page.locator('.gm-dot')).toHaveCount(6);
  await expect(page.locator('.gm-stage')).toContainText('Pergunta 1 de 6');
  const input = page.getByRole('searchbox', { name: 'Nome do Pokémon' });
  const names = ['pikachu', 'garchomp', 'zubat', 'eevee', 'gengar', 'bulbasaur'];
  for (const [i, name] of names.entries()) {
    await input.fill(name);
    await input.press('Enter');
    await expect(page.locator('.gm-feedback')).toBeVisible();
    await page
      .getByRole('button', { name: i < names.length - 1 ? 'Próxima' : 'Ver resultado' })
      .click();
  }
  await expect(page.locator('.gm-final-score')).toContainText('/ 600');
  await expect(page.locator('.gm-question')).toHaveCount(6);
  await page.getByRole('button', { name: 'Ver respostas' }).first().click();
  await expect(page.locator('.gm-answer-list li').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('.gm-final')).toBeVisible();
  await page.goto('/jogos');
  await expect(page.getByRole('link', { name: /Pokrillion/ })).toContainText('Feito hoje');
});

test('Mestre Pokémon: draft a team and follow the journey', async ({ page }) => {
  await page.goto('/jogos/mestre-pokemon');
  await page.getByRole('radio', { name: /Johto/ }).click();
  await page.getByRole('button', { name: 'Desafio do dia' }).click();
  await page.getByRole('button', { name: /Trocar opções \(2\)/ }).click();
  await expect(page.getByRole('button', { name: /Trocar opções \(1\)/ })).toBeVisible();
  for (let round = 0; round < 6; round++) await page.locator('.gm-offer').first().click();
  await expect(page.getByRole('list', { name: 'Seu time' }).locator('li.is-filled')).toHaveCount(6);
  await expect(page.locator('.gm-rating')).toContainText('Nota do time');
  // What the engine would have picked from the same options, and each team's chance.
  await expect(page.locator('.gm-best')).toContainText('E se o motor escolhesse?');
  await expect(page.locator('.gm-best')).toContainText('O motor escolhe');
  // One battle per tap, chosen before starting.
  await page.getByRole('radio', { name: 'Uma por vez' }).click();
  await page.getByRole('button', { name: 'Partir para a jornada' }).click();
  await expect(page.locator('.gm-battle')).toHaveCount(1);
  await page.getByRole('button', { name: 'Próxima batalha' }).click();
  await expect(page.locator('.gm-battle')).toHaveCount(2);
  await page.getByRole('button', { name: 'Pular para o fim' }).click();
  await expect(page.locator('.gm-final')).toBeVisible();
  // How far the engine's team would have gone on the same journey.
  await expect(page.locator('.gm-engine-journey')).toContainText('E o time do motor?');
  await page.locator('.gm-battle').first().getByRole('button', { name: 'Ver a batalha' }).click();
  await expect(page.locator('.gm-duels li').first()).toBeVisible();
  await page.getByRole('button', { name: 'Nova jornada' }).click();
  await page.getByRole('radio', { name: /Johto/ }).click();
  await expect(page.getByRole('radio', { name: /Johto/ })).toContainText('Feito hoje');
  await page.getByRole('button', { name: 'Continuar o desafio do dia' }).click();
  await expect(page.locator('.gm-final')).toBeVisible();
});

test('Mestre Pokémon: coming back in the middle of a journey shows the game at the top', async ({
  page,
}) => {
  const top = () =>
    page.locator('.gm-page').evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await page.goto('/jogos/mestre-pokemon');
  await page.getByRole('button', { name: 'Desafio do dia' }).click();
  await page.locator('.gm-offer').first().click();
  await page.goto('/jogos');
  await page.getByRole('link', { name: /^Mestre Pokémon/ }).click();
  await expect(page.locator('.gm-offer').first()).toBeVisible();
  await expect.poll(top).toBeLessThanOrEqual(8);

  // In the middle of the battles too: the screen no longer follows them down.
  for (let round = 1; round < 6; round++) await page.locator('.gm-offer').first().click();
  await page.getByRole('button', { name: 'Partir para a jornada' }).click();
  await expect(page.locator('.gm-battle').nth(1)).toBeVisible();
  await page.goto('/jogos');
  await page.getByRole('link', { name: /^Mestre Pokémon/ }).click();
  await expect.poll(top).toBeGreaterThanOrEqual(0);
  await page.waitForTimeout(3000);
  expect(await top()).toBeGreaterThanOrEqual(0);
  expect(await top()).toBeLessThanOrEqual(8);
});

test('Mestre Pokémon Hard: regions unlock one by one, also by password', async ({ page }) => {
  await page.goto('/jogos/mestre-pokemon');
  await page.getByRole('radio', { name: 'Hard', exact: true }).click();
  await expect(page.getByRole('radio', { name: /^Kanto/ })).toBeEnabled();
  const johto = page.getByRole('radio', { name: /^Johto/ });
  await expect(johto).toBeDisabled();
  await expect(johto).toContainText('Zere Kanto no Hard');
  await expect(page.getByRole('radio', { name: /Magnara/ })).toContainText(
    'Zere todas as regiões no Hard',
  );

  const password = page.getByLabel('Tenho uma senha');
  await password.fill('xyz');
  await page.getByRole('button', { name: 'Usar senha' }).click();
  await expect(page.getByRole('status')).toContainText('Senha não reconhecida');
  await password.fill(' dunsparce ');
  await page.getByRole('button', { name: 'Usar senha' }).click();
  await expect(page.getByRole('status')).toContainText('Johto liberada');
  await expect(johto).toBeEnabled();
  await expect(page.getByRole('radio', { name: /^Hoenn/ })).toBeDisabled();

  // A Hard journey: no new options.
  await johto.click();
  await page.getByRole('button', { name: 'Jogo livre' }).click();
  await expect(page.locator('.gm-run-head')).toContainText('Johto Hard');
  await expect(page.getByRole('button', { name: /Trocar opções/ })).toHaveCount(0);
});

test('Mestre Pokémon Madness: sealed until its password, then a knockout tournament', async ({
  page,
}) => {
  await page.goto('/jogos/mestre-pokemon');
  const sealed = page.locator('.gm-region--madness');
  await expect(sealed).toBeDisabled();
  await expect(sealed).toHaveText('');

  await page.getByLabel('Tenho uma senha').fill('arceus');
  await page.getByRole('button', { name: 'Usar senha' }).click();
  await expect(page.getByRole('status')).toContainText('desafio secreto');
  const madness = page.getByRole('radio', { name: /^Madness/ });
  await expect(madness).toBeEnabled();
  await madness.click();
  await page.getByRole('button', { name: 'Jogo livre' }).click();
  await expect(page.locator('.gm-run-head')).toContainText('Madness');
  await expect(page.getByRole('button', { name: /Trocar opções/ })).toHaveCount(0);
  for (let round = 0; round < 6; round++) await page.locator('.gm-offer').first().click();
  await page.getByRole('button', { name: 'Partir para a jornada' }).click();
  await page.getByRole('button', { name: 'Pular para o fim' }).click();
  await expect(page.locator('.gm-bk-col').first()).toContainText('Oitavas de final');
  await expect(page.locator('.gm-bk-col').first().locator('.gm-bk-match')).toHaveCount(8);
  // The tournament goes on to the end: a champion is always shown.
  await expect(page.locator('.gm-bk-champion .gm-bk-slot')).not.toHaveText('');
  await expect(page.locator('.gm-bk .is-player').first()).toBeVisible();
  await expect(page.locator('.gm-tc-ribbon')).toContainText('Madness');
});

test('Mestre Pokémon: the Arceus battle opens only after beating Red in Hard', async ({ page }) => {
  await page.goto('/jogos/mestre-pokemon/monte-prateado/arceus');
  await expect(page).toHaveURL(/\/jogos\/mestre-pokemon\/$/);

  await page.addInitScript(() => {
    const trip = {
      region: 'nacional',
      seed: 'hard:e2e',
      daily: false,
      day: '2026-12-06',
      picks: [350, 640, 466, 452, 866, 881],
      mode: 'hard',
    };
    localStorage.setItem('adibdex-games:mestre:monte-prateado', JSON.stringify(trip));
    localStorage.setItem('adibdex-games:mestre:prateado:hard:e2e', 'true');
  });
  await page.goto('/jogos/mestre-pokemon/monte-prateado/arceus');
  await expect(page.locator('.ms-dialog')).toContainText('tremer');
  await page.getByRole('button', { name: 'Pular a introdução' }).click();
  await expect(page.getByRole('region', { name: 'Batalha contra Arceus' })).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Arceus' })).toBeVisible();
  await page.getByRole('button', { name: 'Pular' }).click();
  await expect(page.locator('.ar-end h1')).toContainText('Arceus');
  await expect(page.getByRole('link', { name: 'Descer a montanha' })).toBeVisible();
});

test('Tic Poke Toe: players take turns and a wrong answer passes the turn', async ({ page }) => {
  await page.goto('/jogos/tic-poke-toe');
  await expect(page.locator('.gm-turn')).toContainText('Vez do Vermelho');
  await page.getByRole('gridcell').first().click();
  const input = page.getByRole('searchbox', { name: 'Nome do Pokémon' });
  await input.fill('magikarp');
  await input.press('Enter');
  // Magikarp fits almost nothing: either it took the square or the turn passed to Blue.
  await expect(page.locator('.gm-turn')).toContainText('Vez do Azul');
  await page.getByRole('button', { name: 'Passar a vez' }).click();
  await expect(page.locator('.gm-turn')).toContainText('Vez do Vermelho');
  await page.getByRole('button', { name: 'Encerrar pela raridade' }).click();
  await expect(page.locator('.gm-final')).toBeVisible();
  await page.getByRole('button', { name: 'Nova partida' }).click();
  await expect(page.locator('.gm-turn')).toContainText('Vez do Azul');
  // Playing again brings the game's top back to the top of the screen.
  await expect
    .poll(() => page.locator('.gm-page').evaluate((el) => el.getBoundingClientRect().top))
    .toBeLessThanOrEqual(8);
});

test('search boxes clear with the X key', async ({ page }) => {
  await page.goto('/');
  const home = page.getByRole('searchbox', { name: 'Buscar na Pokédex' });
  await home.fill('pikachu');
  await page.getByRole('button', { name: 'Limpar busca' }).click();
  await expect(home).toHaveValue('');
  await expect(home).toBeFocused();
  await expect(page.getByRole('button', { name: 'Limpar busca' })).toHaveCount(0);

  await page.goto('/jogos/sudomon');
  await page.getByRole('gridcell').first().click();
  const guess = page.getByRole('searchbox', { name: 'Nome do Pokémon' });
  await guess.fill('char');
  await page.getByRole('button', { name: 'Limpar busca' }).click();
  await expect(guess).toHaveValue('');
});

test('Randomizer: draws only on request, one at a time with different rules', async ({ page }) => {
  await page.goto('/');
  await page.locator('a.home-tool-strip[href^="/jogos/randomizer"]').click();
  await expect(page.getByRole('heading', { name: 'Randomizer', exact: true })).toBeVisible();
  const slots = page.locator('.rd-team > li');
  await expect(slots).toHaveCount(6);
  await expect(page.locator('.rd-team > li.is-filled')).toHaveCount(0);

  const chooseType = async (type: string) => {
    await page.getByRole('button', { name: /^Filtros/ }).click();
    await page.getByRole('button', { name: 'Limpar', exact: true }).last().click();
    await page.getByRole('button', { name: /^Filtros/ }).click();
    await page.getByRole('button', { name: type, exact: true }).first().click();
    await page.getByRole('button', { name: 'Aplicar Filtros' }).click();
  };
  await chooseType('Lutador');
  // Changing the rules draws nothing.
  await expect(page.locator('.rd-team > li.is-filled')).toHaveCount(0);
  await page.getByRole('button', { name: 'Randomizar um' }).click();
  await expect(slots.nth(0)).toContainText('Lutador');
  await page.getByRole('button', { name: 'Travar o 1º' }).click();

  await chooseType('Fogo');
  await expect(slots.nth(0)).toContainText('Lutador');
  await page.getByRole('button', { name: 'Randomizar um' }).click();
  await expect(slots.nth(1)).toContainText('Fogo');
  const first = await slots.nth(0).locator('.gm-ball-name').textContent();

  await page.getByRole('button', { name: 'Randomizar', exact: true }).click();
  await expect(page.locator('.rd-team > li.is-filled')).toHaveCount(6);
  await expect(slots.nth(0).locator('.gm-ball-name')).toHaveText(first!);
  for (const slot of (await slots.all()).slice(1)) await expect(slot).toContainText('Fogo');

  await page.getByRole('button', { name: 'Abrir no Team Builder' }).click();
  await expect(page).toHaveURL(/\/teambuilder\/z/);
  await expect(page.getByRole('heading', { name: 'Team Builder' })).toBeVisible();
});
