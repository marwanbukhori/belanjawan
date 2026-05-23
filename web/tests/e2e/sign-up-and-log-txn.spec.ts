import { test, expect } from '@playwright/test';

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';

async function fetchLatestMagicLink(email: string): Promise<string> {
  // Mailpit messages list endpoint returns newest-first.
  for (let i = 0; i < 30; i++) {
    const listRes = await fetch(`${MAILPIT_URL}/api/v1/messages`);
    if (listRes.ok) {
      const list = await listRes.json();
      const messages = list?.messages ?? [];
      const mine = messages.find((m: any) =>
        Array.isArray(m.To) && m.To.some((t: any) => t.Address === email)
      );
      if (mine) {
        const detailRes = await fetch(`${MAILPIT_URL}/api/v1/message/${mine.ID}`);
        if (detailRes.ok) {
          const detail = await detailRes.json();
          const body: string = (detail.Text ?? '') + '\n' + (detail.HTML ?? '');
          // Prefer the verify URL (it sets cookies); fall back to any http(s) link.
          const verify = body.match(/https?:\/\/[^\s"<>]+\/auth\/v1\/verify[^\s"<>]+/)?.[0];
          if (verify) return verify;
          const any = body.match(/https?:\/\/[^\s"<>]+/)?.[0];
          if (any) return any;
        }
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No magic link delivered for ${email}`);
}

test('new user can sign up, create household, and log a transaction', async ({ page }) => {
  const email = `e2e-${Date.now()}@belanjawan.test`;

  await page.goto('/auth/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: /send magic link/i }).click();
  await expect(page.getByText(/check your email/i)).toBeVisible();

  const link = await fetchLatestMagicLink(email);
  // Follow the magic link. Supabase verifies + sets cookies + redirects to '/'.
  await page.goto(link);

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
