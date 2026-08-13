import { expect, test as setup } from '@playwright/test';

setup('admin', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder('Username/Email').click();
  await page.getByPlaceholder('Username/Email').fill('admin@aiva.com');
  await page.getByPlaceholder('Password').click();
  await page.getByPlaceholder('Password').fill('admin123');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByTestId('user-center-button')).toBeVisible();

  await page.evaluate(() => {
    localStorage.setItem('AIVA_DESIGNABLE', 'true');
  });
  await page.context().storageState({
    path: process.env.PLAYWRIGHT_AUTH_FILE,
  });
});
