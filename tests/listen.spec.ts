import { contexts, lowest, meter, peak, pitch, workers } from './audio';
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

// 'default' is FLAC with 44.1 kHz, the other sources are PCM with 48 kHz. The first new group is the one of the browser
const changeSource = (server: MockServer, stream_id: string) => server.change('Group.SetStream', { id: 'n10', stream_id });

test('plays FLAC with the right polarity and pitch after the source was changed', async ({ page, server }) => {
  await meter(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Listen here' }).click();
  await expect.poll(() => peak(page), { timeout: 15000 }).toBeGreaterThan(SOUND);
  await changeSource(server, 'default');
  await expect.poll(() => workers(page)).toBe(1);
  await page.waitForTimeout(4000);
  expect(await peak(page)).toBeGreaterThan(-1.5 * await lowest(page));
  expect(Math.abs(await pitch(page) - 440)).toBeLessThan(10);
  await changeSource(server, 'spotify');
  await expect.poll(() => workers(page)).toBe(0);
  await page.waitForTimeout(4000);
  expect(await peak(page)).toBeGreaterThan(SOUND);
  expect(Math.abs(await pitch(page) - 440)).toBeLessThan(10);
  expect(await contexts(page)).toBe(1);
});

test('still plays after many changes of the source', async ({ page, server }) => {
  await meter(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Listen here' }).click();
  await expect.poll(() => peak(page), { timeout: 15000 }).toBeGreaterThan(SOUND);
  for (let i = 0; i < 10; i++)
    await changeSource(server, i % 2 ? 'spotify' : 'tv');
  await page.waitForTimeout(3000);
  for (let i = 0; i < 5; i++) {
    expect(await peak(page)).toBeGreaterThan(SOUND);
    await page.waitForTimeout(200);
  }
});

test('leaves nothing behind when it is stopped', async ({ page, server }) => {
  await meter(page);
  await page.goto('/');
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Listen here' }).click();
    await expect.poll(() => peak(page), { timeout: 15000 }).toBeGreaterThan(SOUND);
    await page.getByRole('button', { name: 'Stop listening' }).click();
  }
  await expect.poll(() => contexts(page)).toBe(0);

  // stop while the decoder is still loading
  await changeSource(server, 'default');
  let load = () => { };
  const stopped = new Promise<void>(resolve => { load = resolve; });
  let requested = false;
  await page.route(/\.js$/, async route => { requested = true; await stopped; await route.continue(); });
  await page.getByRole('button', { name: 'Listen here' }).click();
  await expect.poll(() => requested).toBe(true);
  await page.getByRole('button', { name: 'Stop listening' }).click();
  load();
  await page.waitForTimeout(1500);
  expect(await workers(page)).toBe(0);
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
