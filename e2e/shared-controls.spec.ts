import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('select preserves validation, labels, values, disabled state, reset and ref focus', async ({
  page,
}) => {
  const delivery = page.getByLabel('Delivery method');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  expect(
    await delivery.evaluate((element: HTMLSelectElement) => element.validity.valueMissing)
  ).toBe(true);
  await delivery.selectOption({ label: 'MartsPlaza delivery' });
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByLabel('Submitted delivery')).toHaveText('shipping');
  await expect(page.getByLabel('Unavailable')).toBeDisabled();
  await expect(delivery).toHaveClass(/existing-screen-style/);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(delivery).toHaveValue('');
  await page.getByRole('button', { name: 'Focus delivery', exact: true }).click();
  await expect(delivery).toBeFocused();
});

test('dropdown supports keyboard opening, Escape and focus restoration', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Account actions' });
  await trigger.focus();
  await trigger.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('link', { name: 'My orders' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('link', { name: 'My orders' })).toHaveCount(0);
});

test('dropdown dismisses on outside pointer/focus and selecting an action', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Account actions' });
  await trigger.click();
  await page.getByRole('button', { name: 'Outside', exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await page.getByRole('button', { name: 'Outside', exact: true }).focus();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await page.getByRole('link', { name: 'My orders' }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('Tab follows native controls and leaves dropdown without a focus trap', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Account actions' });
  await trigger.focus();
  await trigger.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'My orders' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Outside', exact: true })).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('confirmation defaults to Cancel, traps focus, and restores the trigger on Escape', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Delete example', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Delete example product' });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((node) => node.matches(':modal'))).toBe(true);
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Delete product', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('Confirmed actions')).toHaveText('0');
});

test('confirmation blocks repeated submission and dismissal until the action settles', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Delete example', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete example product' });
  await dialog
    .getByRole('button', { name: 'Delete product', exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel('Confirmed actions')).toHaveText('1');
  await expect(dialog).toHaveCount(0);
});

test('failed confirmation stays open with a persistent safe error and permits retry/cancel', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Fail example', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete example product' });
  await dialog.getByRole('button', { name: 'Delete product', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText(
    'Could not complete this action. Please try again.'
  );
  await expect(dialog).not.toContainText('private-provider-error');
  await expect(dialog.getByRole('button', { name: 'Delete product', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel('Confirmed actions')).toHaveText('0');
});

test('toasts use appropriate live roles and dismissing one does not remove inline payment errors', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Success notification', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Store settings saved.' })).toBeVisible();
  await page.getByRole('button', { name: 'Error notification', exact: true }).click();
  const toast = page.locator('.Toastify__toast').filter({ hasText: 'Could not save settings.' });
  await expect(toast).toBeVisible();
  await expect(toast).toHaveAttribute('role', 'alert');
  await page.getByRole('button', { name: 'Error notification', exact: true }).click();
  await expect(toast).toHaveCount(1);
  await toast.getByRole('button', { name: /close/i }).click();
  await expect(toast).toHaveCount(0);
  await expect(page.locator('#payment-error')).toBeVisible();
  await page.getByRole('button', { name: 'Error notification', exact: true }).click();
  await expect(toast).toBeVisible();
  await page.getByRole('button', { name: 'Clear named error', exact: true }).click();
  await expect(toast).toHaveCount(0);
  await page.getByRole('button', { name: 'Invalid notification', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Could not complete the request. Please try again.' })
  ).toBeVisible();
  await expect(page.locator('body')).not.toContainText('provider-secret-must-not-render');
});
