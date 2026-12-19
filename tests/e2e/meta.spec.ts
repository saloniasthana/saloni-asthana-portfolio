import { expect, test } from '@playwright/test';

test('search and social tags are in place @desktop-only', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Saloni Asthana/);
  const meta = (sel: string) => page.locator(sel).getAttribute('content');
  expect(await meta('meta[name="description"]')).toMatch(/Software Engineer/);
  expect(await meta('meta[property="og:title"]')).toBeTruthy();
  expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');
  expect(await page.locator('script[type="application/ld+json"]').count()).toBe(1);
  for (const path of ['/og-image.jpg', '/robots.txt', '/favicon.svg']) expect((await request.get(path)).status(), path).toBe(200);
});

test('without JavaScript, the noscript fallback names Saloni @desktop-only', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(test.info().project.use.baseURL + '/');
  await expect(page.getByRole('heading', { level: 1, name: 'Saloni Asthana' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Résumé (PDF)' })).toBeVisible();
  await ctx.close();
});
