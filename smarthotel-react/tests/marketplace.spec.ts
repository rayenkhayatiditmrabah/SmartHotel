import { expect, test } from '@playwright/test';

test('SmartHotel customer search and booking flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /rechercher|search/i }).click();
  await expect(page).toHaveURL(/\/hotels/);
});
