import { test } from './fixtures';

const pages = [
  ['home', '/'],
  ['national', '/national'],
  ['kanto', '/generation/1'],
  ['charizard', '/pokemon/6'],
  ['eevee', '/pokemon/133'],
  ['mega', '/mega'],
  ['regional', '/regional-forms'],
  ['tb', '/teambuilder'],
  ['404', '/nada-aqui'],
];
for (const scheme of ['light', 'dark'] as const)
  for (const [w, label] of [
    [1280, 'd'],
    [390, 'm'],
  ] as const)
    for (const [name, path] of pages)
      test(`checkup ${name} ${scheme} ${label}`, async ({ page }, info) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width: w, height: 900 });
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        if (name === 'tb') {
          await page.locator('.tb-picker-grid button').first().click();
          await page.locator('.tb-slot--empty').first().click();
          await page.locator('.tb-suggestions button').first().click();
          await page.waitForTimeout(400);
        }
        await page.screenshot({
          path: info.outputPath(`checkup-${name}-${scheme}-${label}.jpg`),
          fullPage: true,
          type: 'jpeg',
          quality: 40,
        });
      });

test('checkup tb casual', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/teambuilder');
  await page.getByRole('radio', { name: 'Casual' }).click();
  await page.getByLabel('Jogo').selectOption('sun-moon');
  await page.locator('.tb-picker-grid button').nth(5).click();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: info.outputPath('checkup-tbcasual-light-d.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 40,
  });
});
