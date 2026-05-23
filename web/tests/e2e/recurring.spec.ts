import { test, expect } from '@playwright/test';

test('user can create a recurring rule', async ({ page }) => {
  const email = `e2e-recur-${Date.now()}@belanjawan.test`;
  const password = 'password123';

  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/onboarding(\/|$)/);
  await page.getByRole('link', { name: /create a household/i }).click();
  await page.getByLabel(/household name/i).fill('Recur E2E');
  await page.getByRole('button', { name: /create household/i }).click();

  await expect(page).toHaveURL(/\/app(\/|$)/);

  await page.goto('/app/recurring');
  await page.getByRole('link', { name: /^add$/i }).click();
  await expect(page).toHaveURL(/\/app\/recurring\/new$/);

  await page.getByLabel(/amount/i).fill('50.00');
  await page.getByLabel(/description/i).fill('Netflix');

  // Account, category — pick first option in each combobox
  const combos = page.getByRole('combobox');
  await combos.nth(0).click();
  await page.getByRole('option').first().click();
  await combos.nth(1).click();
  await page.getByRole('option').first().click();
  // Cadence stays default monthly.

  // Date picker — leave default (today).

  await page.getByRole('button', { name: /create rule/i }).click();

  await expect(page).toHaveURL(/\/app\/recurring$/);
  await expect(page.getByText('Netflix')).toBeVisible();
  await expect(page.getByText('RM 50.00')).toBeVisible();
});
