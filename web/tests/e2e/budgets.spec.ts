import { test, expect } from '@playwright/test';

test('user can create a budget and see progress on dashboard', async ({ page }) => {
  const email = `e2e-budget-${Date.now()}@belanjawan.test`;
  const password = 'password123';

  // Sign up
  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/onboarding(\/|$)/);
  await page.getByRole('link', { name: /create a household/i }).click();
  await page.getByLabel(/household name/i).fill('Budget E2E');
  await page.getByRole('button', { name: /create household/i }).click();

  await expect(page).toHaveURL(/\/app(\/|$)/);

  // Navigate to Budgets and create one
  await page.goto('/app/budgets');
  await page.getByRole('link', { name: /^add$/i }).click();
  await expect(page).toHaveURL(/\/app\/budgets\/new$/);

  await page.getByLabel(/amount/i).fill('500.00');

  // The form has 3 Radix Select comboboxes: Period (index 0), Category (index 1), Member (index 2)
  const selectTriggers = page.getByRole('combobox');

  // Pick first expense category (index 1 = Category select)
  await selectTriggers.nth(1).click();
  const firstCategoryOption = page.getByRole('option').first();
  await expect(firstCategoryOption).toBeVisible({ timeout: 5000 });
  await firstCategoryOption.click();
  await expect(firstCategoryOption).not.toBeVisible({ timeout: 3000 });

  await page.getByRole('button', { name: /create budget/i }).click();

  await expect(page).toHaveURL(/\/app\/budgets$/);
  await expect(page.getByText('RM 0.00 / RM 500.00')).toBeVisible();

  // Dashboard widget shows the budget
  await page.goto('/app');
  await expect(page.getByText(/top budgets/i)).toBeVisible();
  await expect(page.getByText('RM 0.00 / RM 500.00')).toBeVisible();
});
