import { test, expect } from './fixtures';

test('while the app loads, the pre-rendered text stays out of sight behind a loader', async ({
  page,
}) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/assets/*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/pokemon/7/', { waitUntil: 'commit' });
  const summary = page.locator('#root > .prerender');
  await expect(summary).toHaveCount(1);
  const box = await summary.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(1);
  const loader = await page.evaluate(
    () => getComputedStyle(document.getElementById('root')!, '::before').content,
  );
  expect(loader).not.toBe('none');
  release();
  await expect(summary).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the pre-rendered record is readable', async ({ page }) => {
    await page.goto('/pokemon/7/');
    await expect(page.getByRole('heading', { name: 'Squirtle #0007' })).toBeVisible();
  });
});
