import { chromium, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const input = JSON.parse(readFileSync(0, 'utf8'));
const browser = await chromium.launch({
  headless: true,
  ...(existsSync('/usr/bin/chromium')
    ? { executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] }
    : {}),
});
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addCookies([
    {
      name: input.cookieName,
      value: input.access,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:3011/fulfilment/shipping');
  await page.getByRole('heading', { name: 'Delivery options', exact: true }).waitFor();
  const origin = page.getByRole('form', { name: 'Pickup address' });
  assert.equal(
    await origin.getByRole('button', { name: 'Validate address', exact: true }).isDisabled(),
    true
  );
  await page.getByRole('checkbox').check();
  for (const [purpose, title] of [
    ['Store pickup', 'Pickup address'],
    ['Test destination', 'Destination address'],
  ]) {
    const form = page.getByRole('form', { name: title });
    await form.getByLabel('Address label', { exact: true }).fill(purpose);
    await form
      .getByLabel('Street and landmark', { exact: true })
      .fill(purpose === 'Store pickup' ? '22 Synthetic Street' : '24 Synthetic Street');
    await form.getByLabel('City', { exact: true }).fill('Akure');
    await form.getByLabel('State', { exact: true }).fill('Ondo');
    await form.getByLabel('Contact phone', { exact: true }).fill('08000000001');
    await page.waitForTimeout(1200);
    await form.getByRole('button', { name: 'Validate address', exact: true }).click();
    await expect(form.getByRole('status')).toContainText('Validated address:');
  }
  const form = page.getByRole('form', { name: 'Shipping quote' });
  await form
    .getByLabel('Validated pickup address', { exact: true })
    .selectOption({ label: 'Store pickup — 22 Synthetic Street, Akure, Ondo, Nigeria' });
  await form
    .getByLabel('Validated destination', { exact: true })
    .selectOption({ label: 'Test destination — 24 Synthetic Street, Akure, Ondo, Nigeria' });
  await form.getByLabel('Package category', { exact: true }).selectOption({ label: 'Fashion' });
  await form
    .getByLabel('Pickup date', { exact: true })
    .fill(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  await form.getByLabel('Item name', { exact: true }).fill('Cotton shirt');
  await form.getByLabel('Description', { exact: true }).fill('One packaged cotton shirt');
  await form.getByLabel('Unit weight (kg)', { exact: true }).fill('0.250');
  await form.getByLabel('Unit value (₦)', { exact: true }).fill('1000.25');
  for (const [label, value] of [
    ['Length (cm)', '12'],
    ['Width (cm)', '10'],
    ['Height (cm)', '5'],
  ])
    await form.getByLabel(label, { exact: true }).fill(value);
  await page.waitForTimeout(1200);
  await form.getByRole('button', { name: 'Get delivery quotes', exact: true }).click();
  await expect(form.getByRole('status')).toContainText('Courier quotes received');
  const quotes = page.getByRole('region', { name: 'Saved delivery quotes' });
  await quotes.getByRole('heading', { name: 'Synthetic Courier' }).waitFor();
  await expect(quotes).toContainText('₦1,500.25');
  await expect(quotes).toContainText('₦1,400.10');
  await expect(quotes).toContainText('Checkout selection is not available yet');
  const book = quotes.getByRole('button', { name: 'Book shipment', exact: true }).first();
  await expect(book).toBeDisabled();
  await quotes.getByRole('checkbox').first().check();
  await page.waitForTimeout(1200);
  await book.click();
  await expect(quotes.getByRole('status').first()).toContainText('Booking received');
  await page.waitForTimeout(1200);
  await quotes.getByRole('button', { name: 'Refresh shipment', exact: true }).first().click();
  await expect(quotes.getByRole('status').first()).toContainText('Courier booking verified');
  await expect(quotes).toContainText('Courier status: Awaiting courier confirmation');
  await page.screenshot({ path: input.artifacts + '/shipping-sandbox-1440.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: input.artifacts + '/shipping-sandbox-390.png', fullPage: true });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
    false
  );
} finally {
  await browser.close();
}
