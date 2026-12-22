import { test, expect } from './fixtures';

for (const path of ['/', '/pokemon/7/']) {
  test(`${path} can be added to the phone's home screen with name and icon`, async ({
    page,
    request,
  }) => {
    await page.goto(path);
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
      'content',
      'AdibDex',
    );
    const touchIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(manifestHref!)).json();
    expect(manifest).toMatchObject({
      short_name: 'AdibDex',
      start_url: '/',
      display: 'standalone',
    });

    for (const icon of [
      { src: touchIcon!, sizes: '180x180' },
      ...(manifest.icons as { src: string; sizes: string }[]),
    ]) {
      const size = await page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return `${image.naturalWidth}x${image.naturalHeight}`;
      }, icon.src);
      expect(size).toBe(icon.sizes);
    }
  });
}

test.describe('on an iPhone', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  });

  test('the home button explains how to add the site, iPhone steps first', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Usar como app' }).click();
    const dialog = page.getByRole('dialog', { name: 'AdibDex na tela de início' });
    await expect(dialog.getByRole('heading', { level: 3 }).first()).toHaveText(/iPhone/);
    await expect(dialog.getByText('“Adicionar à Tela de Início”')).toBeVisible();
    await dialog.getByRole('button', { name: 'Fechar' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('the button is gone when the site is already open as an app', async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }),
    );
    await page.goto('/');
    await expect(page.getByRole('searchbox', { name: 'Buscar na Pokédex' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Usar como app' })).toHaveCount(0);
  });
});

test('where the browser can install by itself, one tap opens its own prompt', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Usar como app' }).click();
  await page.evaluate(() => {
    const offer = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(offer, {
      prompt: async () => {
        document.documentElement.dataset.prompted = 'yes';
      },
    });
    window.dispatchEvent(offer);
  });
  await page.getByRole('button', { name: 'Adicionar agora' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-prompted', 'yes');
  await expect(page.getByRole('button', { name: 'Adicionar agora' })).toHaveCount(0);
});
