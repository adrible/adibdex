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
