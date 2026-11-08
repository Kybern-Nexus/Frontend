import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import type { AxeResults } from 'axe-core';
const require = createRequire(resolve(process.cwd(), 'package.json'));
const run = randomUUID();
const backend = resolve(process.cwd(), '../Backend');
function fixture(mode: string) {
  return JSON.parse(
    execFileSync(
      resolve(backend, '.venv/bin/python'),
      [resolve(backend, 'scripts/browser_verification.py'), mode, run],
      { cwd: backend, encoding: 'utf8' }
    )
      .trim()
      .split('\n')
      .at(-1) || '{}'
  );
}
let accounts: Record<string, { email: string }>;
let data: {
  store_id: string;
  store_name: string;
  product_id: string;
  conversation_id: string;
  image_url: string;
};
test.beforeAll(() => {
  accounts = fixture('seed');
  data = fixture('web');
});
test.afterAll(() => {
  fixture('cleanup');
});

async function inspect(page: Page, label: string, started: number) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visibleImages = [...document.images].filter((image) => {
      const rect = image.getBoundingClientRect();
      return rect.top < innerHeight && rect.bottom > 0 && rect.width > 0;
    });
    await Promise.all(visibleImages.map((image) => image.decode().catch(() => undefined)));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const readyMs = Date.now() - started;
  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const values = (window as unknown as { webMetrics: { lcp: number; cls: number } }).webMetrics;
    return {
      ...values,
      ttfbMs: nav.responseStart - nav.requestStart,
      fontPreloads: document.querySelectorAll('link[rel="preload"][as="font"]').length,
      jsDecodedBytes: resources
        .filter((r) => r.initiatorType === 'script')
        .reduce((sum, r) => sum + r.decodedBodySize, 0),
      jsBytes: resources
        .filter((r) => r.initiatorType === 'script')
        .reduce((sum, r) => sum + r.transferSize, 0),
      cardCount: document.querySelectorAll('article').length,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  console.log(
    'WEB_METRIC ' +
      JSON.stringify({ label, width: page.viewportSize()!.width, readyMs, ...metrics })
  );
  expect(readyMs, label + ' local ready budget').toBeLessThan(15000);
  expect(metrics.fontPreloads, label + ' font preload budget').toBeLessThanOrEqual(2);
  expect(metrics.overflow, label + ' horizontal overflow').toBe(false);
  expect.soft(metrics.lcp, label + ' observed LCP budget').toBeLessThanOrEqual(2500);
  expect(metrics.jsBytes, label + ' initial script transfer budget').toBeLessThanOrEqual(
    400 * 1024
  );
  expect.soft(metrics.cls, label + ' layout shift budget').toBeLessThanOrEqual(0.1);
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const audit = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (options: unknown) => Promise<AxeResults> } })
      .axe;
    return axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
  });
  const violations = audit.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => ({ target: n.target, failure: n.failureSummary })),
  }));
  console.log(
    'WEB_A11Y ' +
      JSON.stringify({
        label,
        width: page.viewportSize()!.width,
        violations,
        incomplete: audit.incomplete.map((v) => v.id),
      })
  );
  expect.soft(violations, label + ' WCAG automated audit').toEqual([]);
}

test('feed retains a bounded window with backwards pagination and real responsive images', async ({
  page,
}) => {
  await page.goto(`/store/${data.store_id}`);
  const feed = page.getByRole('region', { name: 'Products from stores' });
  await expect(feed.getByRole('article')).toHaveCount(20);
  for (let index = 0; index < 5; index++) {
    await page.getByRole('button', { name: 'Load more products', exact: true }).click();
    await expect(feed.getByRole('article')).toHaveCount(index === 4 ? 85 : (index + 2) * 20);
  }
  await expect(page.getByRole('button', { name: 'Load earlier products' })).toBeVisible();
  await page.getByRole('button', { name: 'Load earlier products' }).click();
  await expect(feed.getByRole('article')).toHaveCount(100);
  await expect(page.getByRole('button', { name: 'Load more products', exact: true })).toBeVisible();
  const image = await page.request.get(
    new URL(data.image_url).pathname.replace('/768.webp', '/320.webp')
  );
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/webp');
  expect(image.headers()['cache-control']).toMatch(/^public, max-age=\d+$/);
  expect(image.headers()['set-cookie']).toBeUndefined();
  expect(image.headers()['vary'] ?? '').not.toMatch(/cookie|authorization/i);
  expect(
    (
      await page.request.get(new URL(data.image_url).pathname.replace('/768.webp', '/999.webp'))
    ).status()
  ).toBe(404);
});

for (const width of [320, 390, 1440]) {
  test(`real home/store/product/bargaining/checkout quality at ${width}px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 900 });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await page.addInitScript(() => {
      const state = { lcp: 0, cls: 0, shifts: [] as unknown[] };
      (window as unknown as { webMetrics: typeof state }).webMetrics = state;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) state.lcp = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) {
            state.cls += shift.value;
            state.shifts.push({
              value: shift.value,
              sources: (
                entry as PerformanceEntry & { sources?: { node?: Element }[] }
              ).sources?.map((source) => source.node?.outerHTML?.slice(0, 180)),
            });
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/login');
    await page.getByLabel('Email address', { exact: true }).fill(accounts.buyer.email);
    await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page).toHaveURL('http://127.0.0.1:3011/');
    let started = Date.now();
    await page.goto('/');
    await expect(page.getByRole('article').first()).toBeVisible();
    await inspect(page, 'home', started);
    started = Date.now();
    await page.goto(`/store/${data.store_id}`);
    await expect(page.getByRole('heading', { name: data.store_name, exact: true })).toBeVisible();
    await expect(page.getByRole('article').first()).toBeVisible();
    await inspect(page, 'store', started);
    started = Date.now();
    await page.goto(`/product/${data.product_id}`);
    await expect(
      page.getByRole('heading', { name: 'Journey cotton shirt 105', exact: true })
    ).toBeVisible();
    const add = page.getByRole('button', { name: 'Add to cart', exact: true });
    await expect(add).toBeEnabled();
    await inspect(page, 'product', started);
    const added = page.waitForResponse(
      (r) => r.request().method() === 'PUT' && r.url().endsWith('/commerce/cart/items')
    );
    await add.click();
    expect((await added).ok()).toBe(true);
    await page.goto('/cart');
    const checkout = page.getByRole('button', {
      name: `Review checkout from ${data.store_name}`,
      exact: true,
    });
    await expect(checkout).toBeEnabled();
    started = Date.now();
    await checkout.click();
    await expect(page.getByRole('heading', { name: 'Review checkout', exact: true })).toBeVisible();
    started = Date.now();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Review checkout', exact: true })).toBeVisible();
    await inspect(page, 'checkout-review', started);
    const csrf = (await (await page.request.get('/api/v1/auth/csrf')).json()).csrf_token;
    const product = await (
      await page.request.get(`/api/v1/catalog/products/${data.product_id}`)
    ).json();
    const negotiation = await page.request.post(
      `/api/v1/conversations/${data.conversation_id}/negotiations`,
      {
        headers: { 'X-CSRF-Token': csrf, Origin: 'http://127.0.0.1:3011' },
        data: {
          product_id: product.id,
          variant_id: product.variants[0].id,
          unit_id: product.variants[0].units[0].id,
          quantity: '1',
        },
      }
    );
    expect(negotiation.status()).toBe(201);
    started = Date.now();
    await page.goto(`/messages?conversation_id=${data.conversation_id}`);
    await expect(page.getByLabel('Message', { exact: true })).toBeEnabled();
    await page.getByLabel('Message', { exact: true }).fill('Can you explain the material?');
    const sent = page.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().endsWith('/messages')
    );
    await page.getByRole('button', { name: 'Send message', exact: true }).click();
    expect((await sent).ok()).toBe(true);
    await expect(
      page.getByText('Can you explain the material?', { exact: true }).first()
    ).toBeVisible();
    await inspect(page, 'bargaining', started);
  });
}
