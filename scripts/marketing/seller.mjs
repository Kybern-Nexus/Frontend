import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { marketingOrigin } from './origin.mjs';
import { createExtractor } from './components.mjs';
import { allowConversationRequest } from './conversations.mjs';
import { allowRequest } from './capture.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const devices = [
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
];
const kinds = ['dashboard', 'inventory', 'editor'];
const scenes = devices.flatMap((device) => kinds.map((kind) => device.name + '-' + kind));

export function readSellerConfig(env = process.env) {
  if (env.MARKETING_DEMO_DATA_CONFIRMED !== '1' ||
      env.MARKETING_DEMO_ACCOUNTS_CONFIRMED !== '1') {
    throw new Error('Confirm curated demo data and dedicated demo accounts before capturing.');
  }
  const origin = marketingOrigin(env);
  const required = (key, preserve = false) => {
    const value = env[key];
    if (!value?.trim()) throw new Error('Missing ' + key);
    return preserve ? value : value.trim();
  };
  const productId = required('MARKETING_SELLER_PRODUCT_ID');
  if (!UUID.test(productId)) throw new Error('Seller product ID must be a UUID.');
  const selected = env.MARKETING_SELLER_SCENES === undefined ? [...scenes]
    : env.MARKETING_SELLER_SCENES.split(',').map((name) => name.trim());
  if (selected.some((name) => !scenes.includes(name)) ||
      new Set(selected).size !== selected.length) {
    throw new Error('Invalid or duplicate MARKETING_SELLER_SCENES; use ' + scenes.join(', '));
  }
  return {
    origin,
    email: required('MARKETING_SELLER_EMAIL'),
    password: required('MARKETING_SELLER_PASSWORD', true),
    storeName: required('MARKETING_STORE_NAME'),
    productId,
    productName: required('MARKETING_SELLER_PRODUCT_NAME'),
    scenes: selected,
    video: env.MARKETING_VIDEO !== '0',
    components: env.MARKETING_COMPONENTS === '1',
  };
}

export function verifySellerIdentity(store, product, config) {
  return store?.data?.store_name === config.storeName &&
    product?.id === config.productId && product?.name === config.productName;
}

export function sellerSceneRoute(kind, productId) {
  if (kind === 'dashboard') return '/seller';
  if (kind === 'inventory') return '/inventory';
  if (kind === 'editor' && UUID.test(productId)) return '/add-product?id=' + productId;
  throw new Error('Invalid seller scene or product ID');
}

// Reuse the Phase 02 policy, permitting only login in the non-recorded context.
async function installPolicy(context, origin, login = false) {
  await context.route('**/*', (route) => {
    const request = route.request();
    const data = {
      url: request.url(), method: request.method(),
      resourceType: request.resourceType(), navigation: request.isNavigationRequest(),
    };
    return (login ? allowConversationRequest(origin, data, true) : allowRequest(origin, data))
      ? route.continue() : route.abort('blockedbyclient');
  });
  await context.routeWebSocket('**/*', (socket) => socket.close());
}

async function getSession(browser, expect, config) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  let stage = 'login page';
  try {
    await installPolicy(context, config.origin, true);
    const page = await context.newPage();
    await page.goto(config.origin + '/login', { waitUntil: 'load' });
    stage = 'merchant login fill';
    await page.getByLabel('Email address', { exact: true }).fill(config.email);
    await page.getByLabel('Password', { exact: true }).fill(config.password);
    stage = 'merchant login submit (waiting for /api/v1/auth/login)';
    const [result] = await Promise.all([
      page.waitForResponse((response) => {
        const url = new URL(response.url());
        return url.origin === config.origin && url.pathname === '/api/v1/auth/login' &&
          response.request().method() === 'POST';
      }),
      page.getByRole('button', { name: 'Log in', exact: true }).click(),
    ]);
    if (!result.ok()) {
      stage = 'merchant login (HTTP ' + result.status() + ')';
      throw new Error('Login rejected');
    }
    stage = 'merchant redirect to /seller';
    try {
      await expect(page).toHaveURL(config.origin + '/seller', { timeout: 20000 });
    } catch {
      stage = 'merchant redirect to /seller (was ' + new URL(page.url()).pathname + ')';
      throw new Error('Unexpected post-login route');
    }
    stage = 'merchant store and selected product verification';
    const [store, product] = await Promise.all([
      page.request.get(config.origin + '/api/v1/store/store', { maxRedirects: 0 }),
      page.request.get(config.origin + '/api/v1/catalog/merchant/products/' + config.productId, {
        maxRedirects: 0,
      }),
    ]);
    if (!store.ok() || !product.ok() ||
        !verifySellerIdentity(await store.json(), await product.json(), config)) {
      throw new Error('Store or product mismatch');
    }
    return await context.storageState();
  } catch {
    // Never propagate assertion dumps containing authentication or private account data.
    throw new Error('Seller verification failed at ' + stage + '. Check the demo seller, store name and merchant product ID/name.');
  } finally {
    await context.close();
  }
}

async function artworkState(page) {
  await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 15000 });
  return page.evaluate(async () => {
    const visible = () => [...document.images].filter((image) => {
      const r = image.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight &&
        r.right > 0 && r.left < innerWidth && getComputedStyle(image).visibility !== 'hidden';
    });
    const end = performance.now() + 5000;
    while (visible().some((image) => !image.complete) && performance.now() < end) {
      await new Promise((done) => setTimeout(done, 100));
    }
    return visible().filter((image) => !image.complete || !image.naturalWidth).length;
  });
}

// Check whether the target is actually visible at its center after scrolling.
// Do not mistake DOM visibility for absence of a sticky overlay.
async function centerTarget(locator) {
  await locator.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  return locator.evaluate((node) => {
    const r = node.getBoundingClientRect();
    const left = Math.max(0, r.left);
    const right = Math.min(innerWidth, r.right);
    const top = Math.max(0, r.top);
    const bottom = Math.min(innerHeight, r.bottom);
    if (right <= left || bottom <= top) return false;
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return Boolean(hit && (hit === node || node.contains(hit)));
  });
}

async function captureScene(browser, expect, config, device, kind, state, output) {
  const name = device.name + '-' + kind;
  const dir = join(output, name);
  const raw = join(dir, '.raw');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const context = await browser.newContext({
    storageState: state, viewport: device.viewport, isMobile: device.isMobile,
    hasTouch: device.hasTouch, deviceScaleFactor: 2, locale: 'en-NG',
    timezoneId: 'Africa/Lagos', serviceWorkers: 'block',
    ...(config.video ? { recordVideo: { dir: raw, size: device.viewport } } : {}),
  });
  const files = [];
  const warnings = [];
  const diagnostics = { imageHttpErrors: 0, imageRequestFailures: 0, apiReadErrors: 0 };
  let recording;
  let stage = 'navigation';
  try {
    await installPolicy(context, config.origin);
    const page = await context.newPage();
    const extractor = config.components ? createExtractor(page, dir, name, files, warnings) : null;
    page.on('response', (response) => {
      if (response.status() < 400) return;
      const request = response.request();
      if (request.resourceType() === 'image') diagnostics.imageHttpErrors++;
      const url = new URL(response.url());
      if (url.origin === config.origin && url.pathname.startsWith('/api/') &&
          request.method() === 'GET') diagnostics.apiReadErrors++;
    });
    page.on('requestfailed', (request) => {
      if (request.resourceType() === 'image') diagnostics.imageRequestFailures++;
    });
    recording = page.video();
    const url = config.origin + sellerSceneRoute(kind, config.productId);
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!response?.ok()) throw new Error('Page response failed');
    await expect(page).toHaveURL(url, { timeout: 20000 });

    const take = async (file, target) => {
      stage = file;
      if (target) {
        await expect(target).toBeVisible({ timeout: 15000 });
        if (!(await centerTarget(target))) {
          warnings.push(file + ': target center is obscured; capture omitted');
          return;
        }
      }
      const missing = await artworkState(page);
      if (missing) warnings.push(file + ': ' + missing + ' broken or pending visible image(s)');
      await page.waitForTimeout(600);
      // Recheck after settling to catch overlays that appeared during layout.
      if (target && !(await centerTarget(target))) {
        warnings.push(file + ': target became obscured; capture omitted');
        return;
      }
      await page.screenshot({ animations: 'disabled', caret: 'hide', scale: 'device', path: join(dir, file) });
      files.push(name + '/' + file);
    };

    if (kind === 'dashboard') {
      stage = 'dashboard readiness';
      await expect(page.getByRole('heading', { name: 'Fulfilment deadlines', exact: true })).toBeVisible({ timeout: 20000 });
      const published = page.getByRole('link').filter({ hasText: 'Published products' }).first();
      await expect(published).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('region', { name: 'Marts activity' })).toBeVisible();
      await take('workspace.png');
      extractor?.mark('workspace-ready');
      if (extractor) await extractor.capture('published-products-card', published);
      stage = '30-day reporting';
      await page.getByLabel('Select reporting period').selectOption('30');
      const report = page.getByText('By paid goods value · selected 30-day period', { exact: true });
      await expect(report).toBeVisible({ timeout: 15000 });
      await take('reporting-30-days.png', report);
      extractor?.mark('reporting-ready');
      const chart = page.getByRole('img', { name: /^Paid merchandise chart for/ }).first();
      if (await chart.isVisible()) await take('paid-merchandise-chart.png', chart);
      else warnings.push('Paid merchandise chart unavailable; no chart capture.');
      if (extractor && await chart.count()) await extractor.capture('paid-merchandise-chart', chart);
      await take('fulfilment-deadlines.png', page.getByRole('heading', { name: 'Fulfilment deadlines', exact: true }));
      await take('marts-activity.png', page.getByRole('region', { name: 'Marts activity' }));
      if (extractor) {
        await extractor.capture('marts-activity', page.getByRole('region', { name: 'Marts activity' }));
        await extractor.capture('fulfilment-deadlines', page.getByRole('region', { name: 'Fulfilment deadlines' }));
      }
    } else if (kind === 'inventory') {
      stage = 'inventory readiness';
      const item = page.getByRole('link', { name: 'Selling preferences for ' + config.productName, exact: true }).first();
      await expect(item).toBeVisible({ timeout: 20000 });
      await expect(page.getByRole('alert').filter({ hasText: 'Inventory could not be loaded' })).toHaveCount(0);
      await take('inventory.png');
      await take('selected-product.png', item);
      if (extractor) {
        await extractor.capture('selling-preferences-control', item);
        const card = item.locator('xpath=ancestor::article[1]');
        if (await card.count()) await extractor.capture('inventory-product-card', card, { media: true });
        else warnings.push('No semantic inventory article for selected product.');
      }
      // Inspect only; never open or submit a stock-movement or pricing mutation.
    } else {
      stage = 'existing product editor readiness';
      const nameInput = page.getByLabel('Product name *', { exact: true });
      await expect(nameInput).toHaveValue(config.productName, { timeout: 20000 });
      await take('product-editor.png');
      await take('product-category.png', page.getByLabel('Category *', { exact: true }));
      if (extractor) {
        await extractor.capture('product-name-field', nameInput);
        await extractor.capture('product-category-field', page.getByLabel('Category *', { exact: true }));
      }
      // Do not modify inputs, upload photos, save drafts or publish products.
      // The editor may expose internal demo pricing and stock: review before sharing.
    }
    if (extractor) await extractor.finish();
    stage = 'final route verification';
    await expect(page).toHaveURL(url);
    await page.waitForTimeout(1000);
  } catch {
    // Stage names are fixed; do not serialize Playwright assertion data.
    throw new Error('Capture failed at ' + stage);
  } finally {
    await context.close();
  }
  if (recording) {
    await recording.saveAs(join(dir, 'journey.webm'));
    files.push(name + '/journey.webm');
  }
  await rm(raw, { recursive: true, force: true });
  if (Object.values(diagnostics).some(Boolean)) warnings.push('Network diagnostics require review.');
  return { scene: name, viewport: device.viewport, deviceScaleFactor: 2, files, warnings, diagnostics };
}

export async function run(env = process.env) {
  const config = readSellerConfig(env);
  const { chromium, expect } = await import('@playwright/test');
  const output = resolve('test-results', 'marketing-seller',
    new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8));
  await mkdir(output, { recursive: true, mode: 0o700 });
  const manifest = {
    version: 1, phase: 3, source: config.origin, capturedAt: new Date().toISOString(),
    requestedScenes: config.scenes, status: 'in-progress', assets: [], failedScenes: [],
    reviewRequired: true,
  };
  const save = () => writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await save();
  let browser;
  try {
    browser = await chromium.launch({
      headless: true, executablePath: env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    });
    const state = await getSession(browser, expect, config);
    for (const device of devices) {
      for (const kind of kinds) {
        const name = device.name + '-' + kind;
        if (!config.scenes.includes(name)) continue;
        console.log('Capturing ' + name);
        try {
          const asset = await captureScene(browser, expect, config, device, kind, state, output);
          manifest.assets.push(asset);
          for (const warning of asset.warnings) console.warn(name + ': ' + warning);
        } catch (error) {
          const message = error instanceof Error && error.message.startsWith('Capture failed at ')
            ? error.message : 'Capture failed during browser or asset setup';
          manifest.failedScenes.push({ scene: name, error: message });
          await rm(join(output, name), { recursive: true, force: true });
          console.error(name + ': ' + message);
        }
        await save();
      }
    }
    manifest.status = manifest.failedScenes.length
      ? (manifest.assets.length ? 'partial' : 'failed')
      : manifest.assets.some((asset) => asset.warnings.length) ? 'complete-with-warnings' : 'complete';
  } catch (error) {
    manifest.status = 'failed';
    const message = error instanceof Error && error.message.startsWith('Seller verification failed')
      ? error.message : 'Seller capture could not complete; check local browser setup.';
    manifest.failedScenes.push(...config.scenes.filter((name) =>
      !manifest.assets.some((asset) => asset.scene === name) &&
      !manifest.failedScenes.some((asset) => asset.scene === name)
    ).map((scene) => ({ scene, error: message })));
    throw new Error(message);
  } finally {
    await browser?.close();
    await save();
    console.log('Review local capture bundle: ' + output);
  }
  if (manifest.failedScenes.length) {
    throw new Error(manifest.assets.length + '/' + config.scenes.length + ' scenes captured; see manifest.json.');
  }
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--help')) console.log('See docs/marketing-seller.md.');
  else run().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
