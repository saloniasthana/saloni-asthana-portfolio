import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SECTIONS = ['About', 'Experience', 'Projects', 'Skills', 'Achievements', 'Contact'];

test.describe('plain page', () => {
  test('shows every section and the résumé', async ({ page, request }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/#/plain');
    for (const name of SECTIONS) await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    const resume = page.getByRole('link', { name: /résumé/i }).first();
    const href = await resume.getAttribute('href');
    expect(href).toBeTruthy();
    expect((await request.get(href!)).status()).toBe(200);
    expect(errors).toEqual([]);
  });

  test('has no serious accessibility problems', async ({ page }) => {
    await page.goto('/#/plain');
    await expect(page.getByRole('heading', { level: 2, name: 'Contact', exact: true })).toBeVisible();
    await page.getByLabel('Your name').waitFor();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });

  test('the owl form checks the letter, then sends it', async ({ page }) => {
    let sent: unknown = null;
    await page.route('**/api/owl', async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await page.goto('/#/plain');
    const form = page.locator('#section-contact form');
    await form.getByRole('button', { name: /Seal & send/ }).click();
    await expect(form.getByText('Please tell me your name.')).toBeVisible();
    await expect(page.getByLabel('Your name')).toHaveAttribute('aria-invalid', 'true');

    await page.getByLabel('Your name').fill('Test Visitor');
    await page.getByLabel('Your email').fill('visitor@example.com');
    await page.getByLabel('Your message').fill('Hello Saloni, this is a smoke test.');
    await page.waitForTimeout(3100); // the form ignores letters sent faster than a person types
    await form.getByRole('button', { name: /Seal & send/ }).click();
    await expect(page.getByText('Your owl is on its way.')).toBeVisible({ timeout: 10_000 });
    expect(sent).toMatchObject({ name: 'Test Visitor', email: 'visitor@example.com', website: '' });
  });
});
