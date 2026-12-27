import { expect, openView, test } from './fixtures';

test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } });

test('is off by default and can be turned on', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('5 speakers connected')).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Listen here' })).toBeVisible();
  await openView(page, 'Settings');
  await page.getByRole('switch', { name: 'Start automatically on open' }).check();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Stop listening' })).toBeVisible();
});

test('offers a button to start, if the browser blocks autoplay', async ({ page }) => {
  // Playwright's own calls count as user activation, so Chrome never blocks here. Do it like Chrome would
  await page.addInitScript(() => {
    let clicked = false;
    addEventListener('click', () => { clicked = true; }, true);
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () {
      return clicked ? play.call(this) : Promise.reject(new DOMException('play() failed because the user did not interact with the document first.', 'NotAllowedError'));
    };
  });
  await page.goto('/#autoplay');
  await expect(page.getByText('The browser blocks autoplay.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Listen here' })).toBeVisible();
  await page.getByRole('button', { name: 'Start now' }).click();
  await expect(page.getByRole('button', { name: 'Stop listening' })).toBeVisible();
});
