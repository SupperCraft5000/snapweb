import { meter, peak } from './audio';
import { expect, MockServer, openView, test } from './fixtures';

// The simulated server plays a tone with a peak of 0.1
const SOUND = 0.02;

test('plays the sound of the server, until it is stopped', async ({ page }) => {
  await meter(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Listen here' }).click();
  await expect.poll(() => peak(page), { timeout: 15000 }).toBeGreaterThan(SOUND);
  expect(await peak(page)).toBeLessThan(0.2);
  await expect(page.getByText('6 speakers connected')).toBeVisible();
  await page.getByRole('button', { name: 'Stop listening' }).click();
  await expect(page.getByText('5 speakers connected')).toBeVisible();
  await expect.poll(() => peak(page)).toBeLessThan(0.001);
});

test('keeps listening after the server was gone', async ({ page, server }) => {
  await meter(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Listen here' }).click();
  await expect.poll(() => peak(page), { timeout: 15000 }).toBeGreaterThan(SOUND);
  await server.stop();
  await expect(page.getByText('No connection to the snapserver')).toBeVisible();
  await server.start();
  await expect.poll(() => peak(page), { timeout: 20000 }).toBeGreaterThan(SOUND);
});

test('stops listening when the address is changed', async ({ page, server }) => {
  const other = new MockServer();
  await other.start();
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Listen here' }).click();
    await expect.poll(async () => (await server.log()).filter(request => request.stream).length).toBe(1);
    await openView(page, 'Settings');
    await page.getByLabel('Address').fill(other.url);
    await page.getByRole('button', { name: 'Save' }).click();
    await server.change('Server.GetStatus', {});
    await openView(page, 'Rooms');
    await expect(page.getByText(/speakers connected/)).toBeVisible();
    await expect.poll(async () => (await fetch(`http://127.0.0.1:${server.port}/players`)).text()).toBe('0');
  } finally {
    await other.stop();
  }
});

test.describe('with a password', () => {
  test.use({ auth: true });
  test('signs in the player, too', async ({ page, server }) => {
    await page.goto('/');
    await page.getByLabel('User').fill('family');
    await page.getByLabel('Password').fill('tür');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('button', { name: 'Listen here' }).click();
    await expect.poll(async () => (await server.log()).filter(request => request.stream)).toEqual([{ stream: 'snapweb', ok: true }]);
  });
});
