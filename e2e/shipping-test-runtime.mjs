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
  await expect(quotes).toContainText(
    'Standalone quote. Store checkout uses saved packing profiles.'
  );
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
  await page.goto('http://127.0.0.1:3011/fulfilment');
  const shipping = page.getByRole('form', { name: 'Shipping profiles', exact: true });
  await shipping.waitFor();
  for (const [label, value] of [
    ['Contact name', 'Synthetic Merchant'],
    ['Nigerian phone number', '08030000001'],
    ['Street address and landmark', '10 Synthetic Market Road'],
    ['City', 'Akure'],
    ['State', 'Ondo'],
  ])
    await shipping.getByLabel(label, { exact: true }).fill(value);
  await shipping.getByRole('button', { name: 'Add packing profile', exact: true }).click();
  await shipping.getByLabel('Profile name', { exact: true }).fill('Synthetic rice pouch');
  await shipping
    .getByLabel('Shipping category', { exact: true })
    .selectOption({ label: 'Fashion' });
  await shipping.getByLabel('Product base unit', { exact: true }).selectOption('measure:kg');
  for (const [label, value] of [
    ['Content weight (kg) per kg', '1'],
    ['Capacity (kg)', '10'],
    ['Empty packaging (kg)', '0.050'],
    ['Length (cm)', '30'],
    ['Width (cm)', '20'],
    ['Height (cm)', '10'],
  ])
    await shipping.getByLabel(label, { exact: true }).fill(value);
  await shipping
    .getByLabel('Synthetic rice · premium', { exact: true })
    .selectOption({ label: 'Synthetic rice pouch' });
  await shipping.getByRole('button', { name: 'Save shipping profiles', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Shipping profiles saved.' })
  ).toBeVisible();
  await page.reload();
  await expect(shipping.getByLabel('Profile name', { exact: true })).toHaveValue(
    'Synthetic rice pouch'
  );
  await expect(shipping.getByLabel('Capacity (kg)', { exact: true })).toHaveValue('10');
  await expect(shipping.getByLabel('Synthetic rice · premium', { exact: true })).not.toHaveValue(
    ''
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
    false
  );
  await page.screenshot({ path: input.artifacts + '/shipping-packing-390.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: input.artifacts + '/shipping-packing-1440.png', fullPage: true });
  const fulfilment = page.getByRole('form', { name: 'Store fulfilment settings', exact: true });
  await fulfilment
    .getByRole('checkbox', { name: 'Offer MartsPlaza courier delivery', exact: true })
    .check();
  await fulfilment.getByRole('button', { name: 'Save fulfilment settings', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Fulfilment settings saved.' })
  ).toBeVisible();
  const added = await page.evaluate(async (selection) => {
    const csrf = await (await fetch('/api/v1/auth/csrf')).json();
    const response = await fetch('/api/v1/commerce/cart/items', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf.csrf_token },
      body: JSON.stringify(selection),
    });
    return { status: response.status, body: await response.json() };
  }, input.selection);
  assert.equal(added.status, 200, JSON.stringify(added.body));
  await page.goto('http://127.0.0.1:3011/cart');
  const checkout = page.getByRole('form', {
    name: 'Checkout options from Synthetic shipping store',
    exact: true,
  });
  await checkout.waitFor();
  for (const [label, value] of [
    ['Recipient name', 'Synthetic Buyer'],
    ['Recipient phone', '08030000001'],
    ['Delivery address', '20 Synthetic Buyer Road'],
    ['City', 'Akure'],
  ]) {
    await checkout.getByLabel(label, { exact: true }).fill(value);
  }
  await checkout.getByRole('combobox', { name: 'State', exact: true }).selectOption('Ondo');
  const quoteResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/shipping/checkout-rates') && response.request().method() === 'POST'
  );
  await checkout.getByRole('button', { name: 'Continue to payment', exact: true }).click();
  const quoted = await (await quoteResponse).json();
  assert.equal(quoted.state, 'complete');
  assert.equal(quoted.result.options.length, 1);
  assert.equal(quoted.result.selected_option.courier_name, 'MartsPlaza delivery');
  assert.equal(quoted.result.selected_option.customer_rate_minor, 150025);
  await page.waitForURL(/\/orders\/[a-f0-9-]+$/);
  await expect(page.getByText('Delivery or pickup', { exact: true })).toBeVisible();
  await expect(page.getByText('₦1,500.25', { exact: true })).toBeVisible();
  await expect(page.getByText('₦2,500.25', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Your delivery fee is fixed once payment succeeds.', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByText('Courier estimate: Within two working days', { exact: true })
  ).toBeVisible();
  await page.screenshot({
    path: input.artifacts + '/shipping-buyer-quoted-order-1440.png',
    fullPage: true,
  });
  await page.clock.install();
  await page.clock.fastForward(16 * 60 * 1000);
  await expect(page.getByText(/^Payment window expired:/)).toBeVisible();
} finally {
  await browser.close();
}
