import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { marketingOrigin } from './origin.mjs';
import { createExtractor } from './components.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VIEWPORTS = [
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
];

const SCENES = VIEWPORTS.flatMap((device) =>
  ['feed', 'product', 'store'].map((kind) => device.name + '-' + kind)
);

export function selectScenes(value) {
  if (value === undefined) return [...SCENES];
  const requested = value.split(',').map((name) => name.trim());
  if (requested.some((name) => !SCENES.includes(name)) ||
      new Set(requested).size !== requested.length) {
    throw new Error('MARKETING_SCENES must contain distinct scene names: ' + SCENES.join(', '));
  }
  return requested;
}

export function readConfig(env = process.env) {
  if (env.MARKETING_DEMO_DATA_CONFIRMED !== '1') {
    throw new Error('Confirm a curated, marketing-approved demo dataset with MARKETING_DEMO_DATA_CONFIRMED=1.');
  }
  const origin = marketingOrigin(env);

  const required = (key) => {
    const value = env[key]?.trim();
    if (!value) throw new Error('Missing ' + key);
    return value;
  };
  const storeId = required('MARKETING_STORE_ID');
  const productId = required('MARKETING_PRODUCT_ID');
  if (!UUID.test(storeId) || !UUID.test(productId)) {
    throw new Error('Provide the UUIDs of the approved demo store and product.');
  }
  return {
    origin,
    storeId,
    productId,
    storeName: required('MARKETING_STORE_NAME'),
    productName: required('MARKETING_PRODUCT_NAME'),
    video: env.MARKETING_VIDEO !== '0',
    components: env.MARKETING_COMPONENTS === '1',
    scenes: selectScenes(env.MARKETING_SCENES),
  };
}

// The capture context is guest-only. Block browser writes, external navigations and
// external API calls; allow public visual assets needed by the actual frontend.
export function allowRequest(origin, { url, method, resourceType, navigation }) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) return false;
  const destination = new URL(url);
  if (destination.origin === origin) return true;
  return !navigation &&
    destination.protocol === 'https:' &&
    ['image', 'font', 'stylesheet', 'media'].includes(resourceType);
}

// Runs in the browser. A failed image is settled, not perpetually loading.
// For a selected card, inspect its rendered descendants, not unrelated cards.
async function inspectArtwork(root) {
  const images = () => [...(root || document).querySelectorAll('img')].filter((image) => {
    const rect = image.getBoundingClientRect();
    const style = getComputedStyle(image);
    return rect.width > 0 && rect.height > 0 &&
      style.visibility !== 'hidden' && style.display !== 'none' &&
      (root || (rect.top < innerHeight && rect.bottom > 0 &&
        rect.left < innerWidth && rect.right > 0));
  });
  const deadline = performance.now() + 8000;
  while (images().some((image) => !image.complete) && performance.now() < deadline) {
    await new Promise((done) => setTimeout(done, 100));
  }
  const current = images();
  return {
    total: current.length,
    broken: current.filter((image) => image.complete && image.naturalWidth === 0).length,
    pending: current.filter((image) => !image.complete).length,
  };
}

async function waitForArtwork(page, card) {
  await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 20000 });
  const state = card ? await card.evaluate(inspectArtwork) : await page.evaluate(inspectArtwork);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  return state;
}

// Keep diagnostics local; never include query strings or credentials from image URLs.
export function imageErrorDetails(url, status) {
  const parsed = new URL(url);
  return { status, resource: parsed.origin + parsed.pathname };
}

const stillOptions = { animations: 'disabled', caret: 'hide', scale: 'device' };
const unavailable = (scope) => scope.getByText('Product photo unavailable', { exact: true });

// A feed/store can legitimately contain unrelated products with missing media.
// Keep their screenshots for review, but never silently approve a missing hero photo.
export function mediaDecision(kind, placeholderCount, state = {}) {
  if (placeholderCount === 0 && !state.broken && !state.pending) return 'ok';
  return kind === 'selected-card' || kind === 'product' ? 'fail' : 'warn';
}

async function viewportPlaceholderCount(page) {
  return unavailable(page).evaluateAll((nodes) => nodes.filter((node) => {
    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return rect.width > 0 && rect.height > 0 &&
      rect.top < innerHeight && rect.bottom > 0 &&
      rect.left < innerWidth && rect.right > 0 &&
      style.visibility !== 'hidden' && style.display !== 'none';
  }).length);
}
const productCard = (page, config) => page
  .getByRole('article', { name: 'Product post from ' + config.storeName, exact: true })
  .filter({ has: page.getByText(config.productName, { exact: true }) })
  .first();

async function scene(browser, expect, config, device, kind, runDir) {
  const route = kind === 'feed' ? '/' : kind === 'product'
    ? '/product/' + config.productId : '/store/' + config.storeId;
  const target = new URL(route, config.origin).href;
  const name = device.name + '-' + kind;
  const dir = join(runDir, name);
  const raw = join(dir, '.raw');
  await mkdir(dir, { recursive: true, mode: 0o700 });

  const context = await browser.newContext({
    viewport: device.viewport,
    isMobile: device.isMobile,
    hasTouch: device.hasTouch,
    deviceScaleFactor: 2,
    locale: 'en-NG',
    timezoneId: 'Africa/Lagos',
    serviceWorkers: 'block',
    ...(config.video ? { recordVideo: { dir: raw, size: device.viewport } } : {}),
  });
  const files = [];
  const warnings = [];
  const mediaDiagnostics = { failedImages: 0, httpImageErrors: 0, blockedImages: 0, imageErrors: [] };
  let recording;
  const checkViewport = async (page, label) => {
    const state = await waitForArtwork(page);
    const count = await viewportPlaceholderCount(page);
    const decision = mediaDecision(kind, count, state);
    const detail = count + ' visible photo placeholder(s), ' + state.broken +
      ' broken image(s), ' + state.pending + ' still loading';
    if (decision === 'fail') {
      throw new Error(name + ': product detail: ' + detail + '. Check approved demo media.');
    }
    if (decision === 'warn') {
      const warning = label + ': ' + detail + '; review before creative use.';
      warnings.push(warning);
      console.warn(name + ': ' + warning);
    }
  };
  try {
    await context.route('**/*', (route) => {
      const request = route.request();
      const allowed = allowRequest(config.origin, {
        url: request.url(),
        method: request.method(),
        resourceType: request.resourceType(),
        navigation: request.isNavigationRequest(),
      });
      if (!allowed && request.resourceType() === 'image') mediaDiagnostics.blockedImages++;
      return allowed ? route.continue() : route.abort('blockedbyclient');
    });
    await context.routeWebSocket('**/*', (socket) => socket.close());
    const page = await context.newPage();
    const extractor = config.components ? createExtractor(page, dir, name, files, warnings) : null;
    page.on('requestfailed', (request) => {
      if (request.resourceType() === 'image') mediaDiagnostics.failedImages++;
    });
    page.on('response', (response) => {
      if (response.request().resourceType() === 'image' && response.status() >= 400) {
        mediaDiagnostics.httpImageErrors++;
        const detail = imageErrorDetails(response.url(), response.status());
        if (mediaDiagnostics.imageErrors.length < 10) mediaDiagnostics.imageErrors.push(detail);
        console.warn(name + ': image HTTP ' + detail.status + ' ' + detail.resource);
      }
    });
    recording = page.video();
    const response = await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!response?.ok()) throw new Error('Navigation failed for ' + kind);
    await expect(page).toHaveURL(target, { timeout: 20000 });

    if (kind === 'product') {
      await expect(page.getByRole('heading', { name: config.productName, exact: true })).toBeVisible();
    } else if (kind === 'store') {
      await expect(page.getByRole('heading', { name: config.storeName, exact: true })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Products from stores' }).getByRole('article').first()).toBeVisible();
    } else {
      // Do not silently select an unrelated product if the approved card is missing.
      await expect(productCard(page, config)).toBeVisible({ timeout: 20000 });
    }

    await checkViewport(page, 'Initial viewport');
    extractor?.mark('initial-viewport-ready');
    await page.waitForTimeout(800); // deliberate hold for raw motion footage
    await page.screenshot({ ...stillOptions, path: join(dir, 'viewport.png') });
    files.push(name + '/viewport.png');

    if (kind === 'feed') {
      const card = productCard(page, config);
      await card.evaluate((node) => node.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      await page.waitForTimeout(900);
      await card.scrollIntoViewIfNeeded();
      const state = await waitForArtwork(page, card);
      const count = await unavailable(card).count();
      if (mediaDecision('selected-card', count, state) === 'fail') {
        throw new Error(name + ': selected card has ' + count + ' photo placeholder(s), ' +
          state.broken + ' broken image(s), ' + state.pending + ' pending image(s). Check its media in the dev app.');
      }
      // Capture a complete selected card separately from the wider feed.
      await checkViewport(page, 'Selected-card viewport');
      await card.screenshot({ ...stillOptions, path: join(dir, 'product-card.png') });
      files.push(name + '/product-card.png');
      if (extractor) {
        await extractor.capture('product-card', card, { media: true });
        // Use a large image belonging to the verified card, not a feed-wide image.
        const images = card.locator('img');
        const candidates = await images.evaluateAll((nodes) => nodes.map((node, index) => {
          const r = node.getBoundingClientRect();
          return { index, area: r.width * r.height, width: r.width, height: r.height };
        }).filter((item) => item.width >= 120 && item.height >= 100).sort((a, b) => b.area - a.area));
        if (candidates.length) {
          await extractor.capture('selected-product-image', images.nth(candidates[0].index), { media: true });
        } else warnings.push('No sufficiently large image found inside selected product card.');
      }
    } else if (kind === 'product') {
      // Capture a second viewpoint, without clicking cart or offer controls.
      await page.evaluate(() => window.scrollBy({ top: Math.round(innerHeight * 0.55), behavior: 'smooth' }));
      await page.waitForTimeout(900);
      await checkViewport(page, 'Secondary product viewport');
      await page.screenshot({ ...stillOptions, path: join(dir, 'detail.png') });
      files.push(name + '/detail.png');
      if (extractor) {
        await extractor.capture('product-title', page.getByRole('heading', { name: config.productName, exact: true }));
        const photo = page.getByRole('img', { name: config.productName, exact: true }).first();
        if (await photo.count()) await extractor.capture('product-photo', photo, { media: true });
        else warnings.push('Product photo selector unavailable; use selected-card media.');
        const add = page.getByRole('button', { name: 'Add to cart', exact: true }).first();
        if (await add.count()) await extractor.capture('add-to-cart-control', add);
      }
    } else if (kind === 'store' && extractor) {
      await extractor.capture('store-title', page.getByRole('heading', { name: config.storeName, exact: true }));
      const card = productCard(page, config);
      if (await card.count()) await extractor.capture('store-product-card', card, { media: true });
      else warnings.push('Selected product card not found on store page.');
    }
    await page.waitForTimeout(1000);
    if (extractor) await extractor.finish();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(message + ' | Image diagnostics: ' + JSON.stringify(mediaDiagnostics), { cause: error });
  } finally {
    // Closing the context finalizes Playwright's WebM recording.
    await context.close();
  }
  if (recording) {
    await recording.saveAs(join(dir, 'journey.webm'));
    files.push(name + '/journey.webm');
  }
  await rm(raw, { recursive: true, force: true });
  return { scene: name, route, viewport: device.viewport, deviceScaleFactor: 2, files, warnings, mediaDiagnostics };
}

export async function run(env = process.env) {
  const config = readConfig(env);
  const { chromium, expect } = await import('@playwright/test');
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  // The existing repository .gitignore already excludes /test-results/.
  const output = resolve('test-results', 'marketing', runId);
  await mkdir(output, { recursive: true, mode: 0o700 });
  const manifest = {
    version: 1,
    status: 'in-progress',
    source: config.origin,
    capturedAt: new Date().toISOString(),
    data: 'operator-confirmed demo dataset; human review required',
    requestedScenes: config.scenes,
    assets: [],
    failedScenes: [],
  };
  const saveManifest = () => writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await saveManifest();
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    });
    for (const device of VIEWPORTS) {
      for (const kind of ['feed', 'product', 'store']) {
        const name = device.name + '-' + kind;
        if (!config.scenes.includes(name)) continue;
        console.log('Capturing ' + name);
        try {
          manifest.assets.push(await scene(browser, expect, config, device, kind, output));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          manifest.failedScenes.push({ scene: name, error: message });
          await rm(join(output, name), { recursive: true, force: true });
          console.error(name + ': ' + message);
        }
        await saveManifest();
      }
    }
    manifest.status = manifest.failedScenes.length > 0
      ? (manifest.assets.length > 0 ? 'partial' : 'failed')
      : manifest.assets.some((asset) => asset.warnings.length > 0 || asset.mediaDiagnostics.httpImageErrors > 0 ||
          asset.mediaDiagnostics.failedImages > 0 || asset.mediaDiagnostics.blockedImages > 0)
        ? 'complete-with-warnings' : 'complete';
  } catch (error) {
    manifest.status = 'failed';
    throw error;
  } finally {
    await browser?.close();
    await saveManifest();
    console.log('Review local capture bundle: ' + output);
  }
  if (manifest.failedScenes.length > 0) {
    throw new Error(manifest.assets.length + '/' + config.scenes.length + ' scenes captured; failed: ' +
      manifest.failedScenes.map((entry) => entry.scene).join(', ') + '. See manifest.json for details.');
  }
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--help')) {
    console.log('See docs/marketing-capture.md for demo-data requirements and usage.');
  } else {
    run().catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
  }
}
