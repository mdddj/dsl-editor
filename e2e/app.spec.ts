import { expect, test } from '@playwright/test';

test('builds a simple settings form from the palette', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'DSL Atelier' })).toBeVisible();
  await page.getByRole('button', { name: 'Add group' }).click();
  await page.getByRole('button', { name: 'Add row' }).click();
  await page.getByRole('button', { name: 'Add textField' }).click();

  await page.getByLabel('Property name').fill('endpointUrl');

  await expect(page.getByText('settings::endpointUrl')).toBeVisible();
});
