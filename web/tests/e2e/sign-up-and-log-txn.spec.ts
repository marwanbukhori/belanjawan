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

  // The form has 2 base-ui Select triggers (Account, Category).
  // base-ui Select.Trigger renders as a <button> with data-slot="select-trigger".
  // base-ui Select popup has data-open attribute when open, data-closed when closed.
  const selectTriggers = page.locator('[data-slot="select-trigger"]');
  // Items scoped inside the open popup.
  const openContent = page.locator('[data-slot="select-content"][data-open]');
  const openItem = openContent.locator('[data-slot="select-item"]').first();

  // Open Account select and pick first item.
  await selectTriggers.nth(0).click();
  await expect(openContent).toBeVisible({ timeout: 5000 });
  await openItem.click();
  // Wait for popup to close before proceeding.
  await expect(openContent).not.toBeVisible({ timeout: 3000 });

  // Open Category select and pick first item.
  await selectTriggers.nth(1).click();
  await expect(openContent).toBeVisible({ timeout: 5000 });
  await openItem.click();
  await expect(openContent).not.toBeVisible({ timeout: 3000 });

  await page.getByLabel(/description/i).fill('lunch at Mydin');
  await page.getByRole('button', { name: /save transaction/i }).click();

  await expect(page).toHaveURL(/\/app\/transactions$/);
  await expect(page.getByText('lunch at Mydin')).toBeVisible();
  await expect(page.getByText('RM 12.34')).toBeVisible();
});
