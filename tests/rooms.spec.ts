import { expect, openView, room, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('5 speakers connected')).toBeVisible();
});

test('shows rooms with source and title, but no offline speakers', async ({ page }) => {
  await expect(page.getByRole('region')).toHaveCount(3);
  await expect(room(page, 'Ground floor')).toContainText('Living room, Kitchen and Dining room');
  await expect(room(page, 'Ground floor')).toContainText('Night Train North');
  await expect(room(page, 'Bathroom')).toContainText('This source sends no track info');
  await expect(page.getByText('Patio')).toHaveCount(0);
});

test('hides the technical group names of Music Assistant', async ({ page, server }) => {
  await server.change('Group.SetName', { id: 'g2', name: 'ma_020000000010' });
  await server.change('Group.SetName', { id: 'g3', name: 'Upstairs' });
  await expect(room(page, 'Upstairs')).toBeVisible();
  await expect(room(page, 'Bathroom')).toBeVisible();
});

test('changes volume and mute of a speaker', async ({ page, server }) => {
  const bathroom = room(page, 'Bathroom');
  await bathroom.getByRole('slider', { name: 'Bathroom' }).fill('55');
  await expect(bathroom.locator('output')).toHaveText('55 %');
  await expect.poll(() => server.requests('Client.SetVolume')).toEqual([{ id: 'bathroom', volume: { muted: false, percent: 55 } }]);
  await bathroom.getByRole('button', { name: 'Mute: Bathroom' }).click();
  await expect.poll(async () => (await server.requests('Client.SetVolume')).at(-1)).toEqual({ id: 'bathroom', volume: { muted: true, percent: 55 } });
});

test('keeps the balance when the volume of a group is changed', async ({ page, server }) => {
  // 46, 62 and 38 are 48.67 on average
  await room(page, 'Ground floor').getByRole('slider', { name: 'All together' }).fill('24');
  await expect.poll(async () => Object.fromEntries((await server.requests('Client.SetVolume')).map(({ id, volume }) => [id, volume.percent])))
    .toEqual({ 'living-room': 23, kitchen: 31, 'dining-room': 19 });
});

test('shows what other apps change', async ({ page, server }) => {
  await server.change('Client.SetVolume', { id: 'bathroom', volume: { muted: false, percent: 12 } });
  await expect(room(page, 'Bathroom').locator('output')).toHaveText('12 %');
});

test('controls the playback', async ({ page, server }) => {
  const floor = room(page, 'Ground floor');
  await floor.getByRole('button', { name: 'Pause' }).click();
  await expect(floor.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await floor.getByRole('slider', { name: 'Position in track' }).fill('200');
  await expect.poll(() => server.requests('Stream.Control')).toEqual([
    { id: 'spotify', command: 'pause' },
    { id: 'spotify', command: 'setPosition', params: { position: 200 } }]);
});

test('changes the source and links only web pages as player', async ({ page, server }) => {
  await expect(room(page, 'Ground floor').getByRole('link', { name: 'Open player' })).toHaveAttribute('href', 'http://127.0.0.1:8081/');
  await room(page, 'Bedroom').getByLabel('Source').selectOption({ label: 'TV' });
  await expect.poll(() => server.requests('Group.SetStream')).toEqual([{ id: 'g3', stream_id: 'tv' }]);
  // the player of this source is a javascript: address
  await expect(room(page, 'Bedroom')).toContainText('No sound right now');
  await expect(room(page, 'Bedroom').getByRole('link')).toHaveCount(0);
});

test('names and changes a group', async ({ page, server }) => {
  await room(page, 'Bathroom').getByRole('button', { name: 'Edit group' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Group name').fill('Ground floor');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('That group name is already in use.');
  await dialog.getByLabel('Group name').fill('Upstairs');
  await dialog.getByRole('checkbox', { name: 'Bedroom' }).check();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(room(page, 'Upstairs')).toContainText('Bathroom and Bedroom');
  await expect(page.getByRole('region')).toHaveCount(2);
  expect(await server.requests('Group.SetClients')).toEqual([{ id: 'g2', clients: ['bathroom', 'bedroom'] }]);
});

test('fits on a small phone in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  for (const views of [['Rooms', 'Devices', 'Settings'], ['Räume', 'Geräte', 'Einstellungen']]) {
    for (const view of views) {
      await openView(page, view);
      await expect(page.getByRole('heading', { level: 1, name: view })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), view).toBeLessThanOrEqual(375);
    }
    if (views[0] === 'Rooms')
      await page.getByRole('button', { name: 'Auf Deutsch umstellen' }).click();
  }
});
