import { test, expect } from '@playwright/test';

test('new user can sign up, create household, and log a transaction', async ({ page }) => {
  const email = `e2e-${Date.now()}@belanjawan.test`;
  const password = 'password123';

  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();

  // Root sends authed user with no household to onboarding.
  await expect(page).toHaveURL(/\/onboarding(\/|$)/);

  await page.getByRole('link', { name: /create a household/i }).click();
  await page.getByLabel(/household name/i).fill('E2E Household');
  await page.getByRole('button', { name: /create household/i }).click();

  await expect(page).toHaveURL(/\/app(\/|$)/);

  // Dashboard has an "Add transaction" button/link.
  await page.getByRole('link', { name: /add transaction/i }).click();

  await expect(page).toHaveURL(/\/app\/transactions\/new$/);
  await page.getByLabel(/amount/i).fill('12.34');

  // The form has 2 Radix Select triggers (Account, Category).
  // Radix Select.Trigger renders as a <button role="combobox">.
  // Radix Select popup items have role="option".
  const selectTriggers = page.getByRole('combobox');

  // Open Account select and pick first item.
  await selectTriggers.nth(0).click();
  const firstOption = page.getByRole('option').first();
  await expect(firstOption).toBeVisible({ timeout: 5000 });
  await firstOption.click();
  // Wait for popup to close before proceeding.
  await expect(firstOption).not.toBeVisible({ timeout: 3000 });

  // Open Category select and pick first item.
  await selectTriggers.nth(1).click();
  const firstOption2 = page.getByRole('option').first();
  await expect(firstOption2).toBeVisible({ timeout: 5000 });
  await firstOption2.click();
  await expect(firstOption2).not.toBeVisible({ timeout: 3000 });

  await page.getByLabel(/description/i).fill('lunch at Mydin');
  await page.getByRole('button', { name: /save transaction/i }).click();

  await expect(page).toHaveURL(/\/app\/transactions$/);
  await expect(page.getByText('lunch at Mydin')).toBeVisible();
  await expect(page.getByText('RM 12.34')).toBeVisible();
});
