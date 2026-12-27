import { expect, MockServer, openView, test } from './fixtures';

test('keeps theme and language', async ({ page }) => {
  await page.goto('/');
  await openView(page, 'Settings');
  for (const [button, theme] of [['Dark', 'dark'], ['Light', 'light']]) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
  await page.getByRole('button', { name: 'Auf Deutsch umstellen' }).click();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Räume');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('connects to another server', async ({ page }) => {
  const other = new MockServer();
  await other.start();
  try {
    await other.change('Client.SetName', { id: 'bathroom', name: 'Sauna' });
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Bathroom' })).toBeVisible();
    await openView(page, 'Settings');
    await page.getByLabel('Address').fill(`127.0.0.1:${other.port}`);
    await page.getByRole('button', { name: 'Save' }).click();
    await openView(page, 'Rooms');
    await expect(page.getByRole('region', { name: 'Sauna' })).toBeVisible();
  } finally {
    await other.stop();
  }
});

test('reconnects after the server was gone', async ({ page, server }) => {
  await page.goto('/');
  await expect(page.getByText('5 speakers connected')).toBeVisible();
  await server.stop();
  await expect(page.getByText('No connection to the snapserver')).toBeVisible();
  await server.start();
  await expect(page.getByText('5 speakers connected')).toBeVisible({ timeout: 15000 });
});
