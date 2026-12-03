import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { marketingOrigin } from './origin.mjs';
import { createExtractor } from './components.mjs';
import { allowRequest } from './capture.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const devices = [
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
];
const roles = ['buyer', 'seller'];
const scenes = devices.flatMap((device) => roles.map((role) => device.name + '-' + role));

export function readConversationConfig(env = process.env) {
  if (env.MARKETING_DEMO_DATA_CONFIRMED !== '1' ||
      env.MARKETING_DEMO_ACCOUNTS_CONFIRMED !== '1') {
    throw new Error('Confirm curated demo data and dedicated demo accounts before capturing.');
  }
  const origin = marketingOrigin(env);
  function required(key, preserve = false) {
    const value = env[key];
    if (!value?.trim()) throw new Error('Missing ' + key);
    return preserve ? value : value.trim();
  }
  const conversationId = required('MARKETING_CONVERSATION_ID');
  const negotiationId = required('MARKETING_NEGOTIATION_ID');
  if (![conversationId, negotiationId].every((id) => UUID.test(id))) {
    throw new Error('Conversation and negotiation IDs must be valid UUIDs.');
  }
  const selected = env.MARKETING_CONVERSATION_SCENES === undefined
    ? scenes : env.MARKETING_CONVERSATION_SCENES.split(',').map((s) => s.trim());
  if (selected.some((s) => !scenes.includes(s)) || new Set(selected).size !== selected.length) {
    throw new Error('Invalid or duplicate MARKETING_CONVERSATION_SCENES; use ' + scenes.join(', '));
  }
  const accounts = {};
  for (const role of roles) {
    if (!selected.some((s) => s.endsWith('-' + role))) continue;
    const prefix = 'MARKETING_' + role.toUpperCase();
    accounts[role] = {
      email: required(prefix + '_EMAIL'),
      password: required(prefix + '_PASSWORD', true),
    };
  }
  if (accounts.buyer && accounts.seller &&
      accounts.buyer.email.toLowerCase() === accounts.seller.email.toLowerCase()) {
    throw new Error('Buyer and seller must use separate dedicated demo accounts.');
  }
  return {
    origin,
    conversationId,
    negotiationId,
    storeName: required('MARKETING_STORE_NAME'),
    marker: required('MARKETING_DEMO_MESSAGE'),
    accounts,
    scenes: selected,
    video: env.MARKETING_VIDEO !== '0',
    components: env.MARKETING_COMPONENTS === '1',
  };
}

// Login is permitted only in a non-recorded authentication context.
// Deal summary preview is a non-committing POST used to render the review panel.
const OFFER_SUMMARY = /^\/api\/v1\/conversations\/offers\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/summary$/i;
export function allowConversationRequest(origin, request, login = false) {
  if (allowRequest(origin, request)) return true;
  const url = new URL(request.url);
  if (url.origin !== origin || url.search || request.method.toUpperCase() !== 'POST' || request.navigation) {
    return false;
  }
  return (login && url.pathname === '/api/v1/auth/login') || (!login && OFFER_SUMMARY.test(url.pathname));
}

async function installPolicy(context, origin, login = false) {
  await context.route('**/*', (route) => {
    const request = route.request();
    return allowConversationRequest(origin, {
      url: request.url(),
      method: request.method(),
      resourceType: request.resourceType(),
      navigation: request.isNavigationRequest(),
    }, login) ? route.continue() : route.abort('blockedbyclient');
  });
  await context.routeWebSocket('**/*', (socket) => socket.close());
}

async function getSession(browser, expect, config, role) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  let stage = 'login page';
  try {
    await installPolicy(context, config.origin, true);
    const page = await context.newPage();
    await page.goto(config.origin + '/login', { waitUntil: 'load' });
    stage = 'login fill';
    await page.getByLabel('Email address', { exact: true }).fill(config.accounts[role].email);
    await page.getByLabel('Password', { exact: true }).fill(config.accounts[role].password);
    stage = 'login submit';
    const login = page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.origin === config.origin && url.pathname === '/api/v1/auth/login' &&
        r.request().method() === 'POST';
    });
    const [result] = await Promise.all([
      login,
      page.getByRole('button', { name: 'Log in', exact: true }).click(),
    ]);
    if (!result.ok()) {
      stage = 'login HTTP ' + result.status();
      throw new Error('Login rejected');
    }
    stage = 'landing page';
    await expect(page).toHaveURL(config.origin + (role === 'seller' ? '/seller' : '/'), {
      timeout: 20000,
    });
    // Check the exact pre-seeded thread with the actual authenticated session.
    // Do not serialize conversation content, credentials or cookies into output files.
    stage = 'thread request';
    const response = await page.request.get(config.origin + '/api/v1/conversations/' + config.conversationId, {
      maxRedirects: 0,
    });
    if (!response.ok()) {
      stage = 'thread HTTP ' + response.status();
      throw new Error('Thread unavailable');
    }
    stage = 'thread verify';
    const detail = await response.json();
    if (detail.store_name !== config.storeName ||
        !Array.isArray(detail.messages) ||
        !detail.messages.some((message) => message.text === config.marker) ||
        !Array.isArray(detail.negotiations) ||
        !detail.negotiations.some((negotiation) => negotiation.id === config.negotiationId)) {
      throw new Error('Demo thread did not match the expected store, message and negotiation');
    }
    return await context.storageState();
  } catch {
    // Playwright assertion details may include account identifiers. Keep errors generic.
    throw new Error(role + ': failed at ' + stage + '. Check demo account access, thread ID, store name, exact message and negotiation ID.');
  } finally {
    await context.close();
  }
}

async function ready(page) {
  await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 15000 });
  return page.evaluate(async () => {
    const visible = () => [...document.images].filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight &&
        r.right > 0 && r.left < innerWidth && getComputedStyle(img).visibility !== 'hidden';
    });
    const deadline = performance.now() + 5000;
    while (visible().some((img) => !img.complete) && performance.now() < deadline) {
      await new Promise((done) => setTimeout(done, 100));
    }
    return visible().filter((img) => !img.complete || !img.naturalWidth).length;
  });
}

async function captureScene(browser, expect, config, device, role, state, output) {
  const name = device.name + '-' + role;
  const dir = join(output, name);
  const raw = join(dir, '.raw');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const files = [];
  const warnings = [];
  const context = await browser.newContext({
    storageState: state,
    viewport: device.viewport,
    isMobile: device.isMobile,
    hasTouch: device.hasTouch,
    deviceScaleFactor: 2,
    locale: 'en-NG',
    timezoneId: 'Africa/Lagos',
    serviceWorkers: 'block',
    ...(config.video ? { recordVideo: { dir: raw, size: device.viewport } } : {}),
  });
  let recording;
  let step = 'init';
  const still = { animations: 'disabled', caret: 'hide', scale: 'device' };
  try {
    await installPolicy(context, config.origin);
    const page = await context.newPage();
    const extractor = config.components ? createExtractor(page, dir, name, files, warnings) : null;
    recording = page.video();
    const url = config.origin + '/messages?conversation_id=' + config.conversationId;
    step = 'goto';
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!response?.ok()) throw new Error('Conversation page did not load');
    step = 'initial-url';
    await expect(page).toHaveURL(url, { timeout: 20000 });
    // The message region and exact seeded message are grounded in the E2E tests.
    const messages = page.locator('[aria-label="Conversation messages"]');
    const composer = page.getByLabel('Message', { exact: true });
    step = 'composer';
    if (!(await composer.isVisible())) {
      const back = page.getByRole('button', { name: /^(?:💬\s*)?Back to Chat$/ });
      if (await back.isVisible()) await back.click();
    }
    await expect(composer).toBeVisible({ timeout: 20000 });
    step = 'marker';
    const marker = messages.getByText(config.marker, { exact: true }).first();
    await expect(marker).toBeVisible({ timeout: 20000 });
    await marker.scrollIntoViewIfNeeded();
    const take = async (file, locator = page) => {
      const missing = await ready(page);
      if (missing) warnings.push(file + ': ' + missing + ' broken or pending visible image(s)');
      await page.waitForTimeout(750);
      await locator.screenshot({ ...still, path: join(dir, file) });
      files.push(name + '/' + file);
    };
    step = 'chat-screenshots';
    await take('chat.png');
    extractor?.mark('chat-ready');
    if (extractor) {
      await extractor.capture('message-text', marker);
      // Parent is a candidate message container; the geometry check rejects
      // oversized or obscured targets. Do not claim a semantic bubble selector.
      await extractor.capture('message-container', marker.locator('xpath=..'));
    } else await take('message-text.png', marker);
    await page.waitForTimeout(1000);
    step = 'open-offers';
    const offers = page.getByRole('region', { name: 'Offers and deal summaries' });
    if (!(await offers.isVisible())) {
      await page.getByRole('button', { name: /^(?:🤝\s*)?View Deal & Offers$/ }).click();
    }
    await expect(offers).toBeVisible({ timeout: 15000 });
    step = 'negotiation-select';
    const selection = page.getByRole('combobox', { name: 'Negotiation session', exact: true });
    await expect(selection).toBeVisible();
    if (await selection.inputValue() !== config.negotiationId) {
      await selection.selectOption(config.negotiationId);
    }
    await expect(selection).toHaveValue(config.negotiationId);
    step = 'offers-screenshots';
    await take('offers.png');
    extractor?.mark('offers-ready');
    if (extractor) {
      await extractor.capture('negotiation-selector', selection);
      const reviewControl = offers.getByRole('button', { name: 'Review deal summary', exact: true }).first();
      if (await reviewControl.count()) await extractor.capture('review-offer-control', reviewControl);
      await extractor.capture('offers-panel', offers);
    } else await take('offers-panel.png', offers);
    // Opening a review is a UI-only interaction. All HTTP writes remain blocked.
    if (role === 'buyer') {
      step = 'deal-review';
      const review = offers.getByRole('button', { name: 'Review deal summary', exact: true }).first();
      if (await review.isVisible()) {
        await review.click();
        const summary = offers.getByRole('form', { name: 'Deal summary' })
          .or(page.getByRole('dialog', { name: 'Review your deal', exact: true })).first();
        await expect(summary).toBeVisible({ timeout: 15000 });
        await take('deal-review.png');
        extractor?.mark('deal-review-ready');
        if (extractor) await extractor.capture('deal-review-panel', summary);
        else await take('deal-review-panel.png', summary);
      } else {
        warnings.push('No reviewable offer in this pre-seeded negotiation; deal review omitted.');
      }
    }
    await page.waitForTimeout(1000);
    if (extractor) await extractor.finish();
    step = 'final-url';
    // Refuse to keep footage if the browser has navigated to an unintended page.
    await expect(page).toHaveURL((current) =>
      current.origin === config.origin && current.pathname === '/messages' &&
      current.searchParams.get('conversation_id') === config.conversationId &&
      (!current.searchParams.has('negotiation_id') ||
        current.searchParams.get('negotiation_id') === config.negotiationId)
    );
  } catch (err) {
    console.error(name + ': failed at step ' + step);
    throw err;
  } finally {
    await context.close();
  }
  if (recording) {
    await recording.saveAs(join(dir, 'journey.webm'));
    files.push(name + '/journey.webm');
  }
  await rm(raw, { recursive: true, force: true });
  return { scene: name, role, viewport: device.viewport, deviceScaleFactor: 2, files, warnings };
}

export async function run(env = process.env) {
  const config = readConversationConfig(env);
  const { chromium, expect } = await import('@playwright/test');
  const runId = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const output = resolve('test-results', 'marketing-conversations', runId);
  await mkdir(output, { recursive: true, mode: 0o700 });
  const manifest = {
    version: 1, phase: 2, source: config.origin, capturedAt: new Date().toISOString(),
    requestedScenes: config.scenes, status: 'in-progress', assets: [], failedScenes: [],
    reviewRequired: true,
  };
  const save = () => writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await save();
  let browser;
  const sessions = {};
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    });
    for (const role of roles) {
      if (!config.accounts[role]) continue;
      try {
        sessions[role] = await getSession(browser, expect, config, role);
      } catch (err) {
        console.error(err instanceof Error ? err.message : role + ': demo login/thread verification failed; skipping its scenes.');
      }
    }
    for (const device of devices) {
      for (const role of roles) {
        const name = device.name + '-' + role;
        if (!config.scenes.includes(name)) continue;
        console.log('Capturing ' + name);
        try {
          if (!sessions[role]) throw new Error('Authentication or demo thread verification failed');
          manifest.assets.push(await captureScene(browser, expect, config, device, role, sessions[role], output));
        } catch {
          // Do not save assertion dumps, page HTML, trace or failed recordings of private UI.
          const error = 'Capture failed: verify the seeded chat, offer selectors and session.';
          manifest.failedScenes.push({ scene: name, error });
          await rm(join(output, name), { recursive: true, force: true });
          console.error(name + ': ' + error);
        }
        await save();
      }
    }
    manifest.status = manifest.failedScenes.length
      ? (manifest.assets.length ? 'partial' : 'failed')
      : manifest.assets.some((asset) => asset.warnings.length) ? 'complete-with-warnings' : 'complete';
  } catch {
    manifest.status = 'failed';
    throw new Error('Conversation capture could not complete; check local browser setup.');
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
  if (process.argv.includes('--help')) console.log('See docs/marketing-conversations.md.');
  else run().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
