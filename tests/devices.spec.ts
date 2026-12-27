import { expect, openView, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await openView(page, 'Devices');
});

test('renames a device', async ({ page, server }) => {
  await page.getByRole('button', { name: 'Settings: Kitchen' }).click();
  await page.getByRole('dialog').getByLabel('Name', { exact: true }).fill('Küche');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Settings: Küche' })).toBeVisible();
  expect(await server.requests('Client.SetName')).toEqual([{ id: 'kitchen', name: 'Küche' }]);
});

test('sends the latency right away and takes it back on cancel', async ({ page, server }) => {
  await page.getByRole('button', { name: 'Settings: Kitchen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '+50' }).click();
  await expect.poll(() => server.requests('Client.SetLatency')).toEqual([{ id: 'kitchen', latency: 50 }]);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect.poll(async () => (await server.requests('Client.SetLatency')).at(-1)).toEqual({ id: 'kitchen', latency: 0 });
});

test('deletes an offline device only after the time to undo', async ({ page, server }) => {
  await page.getByRole('switch', { name: 'Show offline devices' }).check();
  await page.getByRole('button', { name: 'Patio delete' }).click();
  await expect(page.getByRole('button', { name: 'Patio delete' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Patio delete' })).toBeVisible();

  await page.getByRole('button', { name: 'Patio delete' }).click();
  await page.waitForTimeout(3000);
  expect(await server.requests('Server.DeleteClient')).toEqual([]);
  await expect.poll(() => server.requests('Server.DeleteClient'), { timeout: 8000 }).toEqual([{ id: 'patio' }]);
  await page.waitForTimeout(1500);
  await expect(page.getByRole('button', { name: 'Patio delete' })).toHaveCount(0);
});

test('asks before it deletes a connected device', async ({ page, server }) => {
  await page.getByRole('button', { name: 'Kitchen delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Kitchen delete' })).toBeVisible();
  await page.getByRole('button', { name: 'Kitchen delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete anyway' }).click();
  await expect.poll(() => server.requests('Server.DeleteClient'), { timeout: 10000 }).toEqual([{ id: 'kitchen' }]);
});
