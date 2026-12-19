import { expect, test } from '@playwright/test';

// Software WebGL is slow: shaders can take a minute to compile here. Real GPUs are far faster.
test.describe.configure({ timeout: 300_000 });

test('enter the academy and visit the Great Hall', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const enter = page.getByRole('button', { name: 'Enter the Academy' });
  await enter.waitFor({ timeout: 240_000 });
  await enter.click();
  await expect(page.getByRole('button', { name: /Map/ })).toBeVisible({ timeout: 60_000 });

  await page.evaluate(() => (location.hash = '/hall'));
  await expect(page.locator('#panel-title')).toHaveText('The Great Hall', { timeout: 180_000 });
  if (test.info().project.name === 'phone') {
    // the panel is a bottom sheet here: pull it down by its header to close it
    await page.waitForTimeout(1500);
    const box = (await page.locator('#panel-title').boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 5);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + 40, box.y + 5 + i * 30);
    await page.mouse.up();
  } else {
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('#panel-title')).toHaveCount(0, { timeout: 60_000 });
  expect(errors).toEqual([]);
});
