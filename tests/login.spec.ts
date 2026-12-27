import type { Page } from '@playwright/test';
import { expect, openView, test } from './fixtures';

test.use({ auth: true });

async function signIn(page: Page, password: string, stay = false) {
  await page.getByLabel('User').fill('family');
  await page.getByLabel('Password').fill(password);
  if (stay)
    await page.getByRole('switch', { name: 'Stay signed in' }).check();
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('shows nothing without the right password', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await signIn(page, 'wrong');
  await expect(page.getByRole('alert')).toHaveText('User or password is wrong.');
  await signIn(page, 'tür');
  await expect(page.getByText('5 speakers connected')).toBeVisible();
});

test('remembers the login only on request, until the user signs out', async ({ page, context }) => {
  await page.goto('/');
  await signIn(page, 'tür');
  await expect(page.getByText('5 speakers connected')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('auth'))).toBeNull();
  await openView(page, 'Settings');
  await expect(page.getByText('Signed in as family')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();

  await signIn(page, 'tür', true);
  await expect(page.getByText('5 speakers connected')).toBeVisible();
  const second = await context.newPage();
  await second.goto('/');
  await expect(second.getByText('5 speakers connected')).toBeVisible();
  await openView(second, 'Settings');
  await second.getByRole('button', { name: 'Sign out' }).click();
  await second.reload();
  await expect(second.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});
