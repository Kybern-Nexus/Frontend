import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
let raw = '';
for await (const chunk of process.stdin) raw += chunk;
const data = JSON.parse(raw);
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
      name: data.cookieName,
      value: data.access,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
  const page = await context.newPage();
  await page.route('https://checkout.payluk.ng/escrow-checkout.min.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'window.EscrowCheckout = function(options) { window.testWidgetStarted = true; options.callback(); };',
    })
  );
  await page.goto(`http://127.0.0.1:3011/orders/${data.order}`);
  const panel = page.getByRole('region', { name: 'Payluk sandbox testing' });
  await panel.waitFor();
  const prepare = panel.getByRole('button', { name: 'Prepare test payment', exact: true });
  assert.equal(await prepare.isDisabled(), true);
  await panel.getByRole('checkbox').check();
  await prepare.click();
  await panel.getByText('Test escrow prepared. Continue to verify its quote.').waitFor();
  await panel.getByRole('button', { name: 'Continue test checkout', exact: true }).click();
  await panel.getByText('Quote verified. Continue to open Payluk Test Bank checkout.').waitFor();
  await panel.getByRole('button', { name: 'Continue test checkout', exact: true }).click();
  await panel.getByRole('button', { name: 'Open Payluk test checkout', exact: true }).click();
  assert.equal(await page.evaluate(() => window.testWidgetStarted), true);
  await panel.getByRole('button', { name: 'Refresh payment status', exact: true }).click();
  await page.getByText('Payment pending', { exact: true }).first().waitFor();
  assert.equal(await page.getByText('Payment confirmed.', { exact: true }).count(), 0);
  await page.screenshot({
    path: `${data.artifacts}/payluk-test-checkout-1440.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${data.artifacts}/payluk-test-checkout-390.png`, fullPage: true });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
    false
  );
} finally {
  await browser.close();
}
