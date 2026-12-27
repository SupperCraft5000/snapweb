import { expect, test } from './fixtures';

test.use({ serviceWorkers: 'allow' });

test('can be installed as an app and opens without the web server', async ({ page, context }) => {
  await page.goto('/');
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ short_name: 'Snapweb', display: 'standalone' });
  for (const { src } of manifest.icons)
    expect((await page.request.get('/' + src)).status(), src).toBe(200);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation')).toBeVisible();
});
