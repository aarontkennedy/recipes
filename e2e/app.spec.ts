import { expect, test } from '@playwright/test';

const overflow = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('finds a recipe by search and tag, cooks from it, and comes back to it', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('searchbox', { name: 'Search recipes' }).fill('chile');
  await page.getByRole('button', { name: 'More tags' }).click();
  await page.getByRole('button', { name: 'stew', exact: true }).click();
  await expect(page.locator('[data-results] li')).toHaveCount(1);
  await page.getByRole('link', { name: /Green Chile Stew/ }).click();

  await expect(page.getByRole('heading', { name: 'Green Chile Stew' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Barefeet in the Kitchen' })).toHaveAttribute('href', /barefeetinthekitchen\.com/);

  await page.getByRole('button', { name: '2× the recipe' }).click();
  await expect(page.getByText('Serves 8')).toBeVisible();
  await expect(page.getByText('1 teaspoon kosher salt', { exact: false }).first()).toBeVisible();
  const firstStep = page.locator('.step').first();
  await expect(firstStep.locator('.use').nth(1)).toHaveText('½ cup all-purpose flour (or cornstarch)');
  await page.getByText('olive oil', { exact: false }).first().click();
  await page.getByText('Shake the pork').click();
  await expect(page.locator('[data-done="0.0"]')).toBeChecked();

  await page.getByRole('link', { name: 'Recipes' }).click();
  await expect(page.getByRole('heading', { name: 'Cooking now' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search recipes' })).toHaveValue('chile');

  await page.reload();
  await page.locator('.cooking').getByRole('link', { name: /Green Chile Stew/ }).click();
  await expect(page.getByRole('button', { name: '2× the recipe' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-got="0.5"]')).toBeChecked();
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByText('Serves 4')).toBeVisible();
  await expect(page.locator('[data-got="0.5"]')).not.toBeChecked();
});

test('the list and every recipe fit the phone screen without sideways scrolling', async ({ page }) => {
  await page.goto('./');
  expect(await overflow(page), 'list').toBeLessThanOrEqual(0);
  const hrefs = await page.locator('[data-results] a').evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
  for (const href of hrefs) {
    await page.goto(`./${href}`);
    await expect(page.getByRole('heading', { name: 'Steps' })).toBeVisible();
    expect(await overflow(page), href).toBeLessThanOrEqual(0);
  }
});

test('About and Settings open from the list, and the dark appearance sticks', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Where the recipes come from' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to recipes' }).click();

  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Dark' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
});
