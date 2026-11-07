import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { resolve } from 'node:path';

const run = randomUUID();
const backend = resolve(process.cwd(), '../Backend');
const guestHashes = new Set<string>();
function fixture(mode: string) {
  return execFileSync(
    resolve(backend, '.venv/bin/python'),
    [
      resolve(backend, 'scripts/browser_verification.py'),
      mode,
      run,
      ...(mode === 'cleanup' ? ['--guest-hashes-stdin'] : []),
    ],
    {
      cwd: backend,
      encoding: 'utf8',
      ...(mode === 'cleanup' ? { input: JSON.stringify([...guestHashes]) } : {}),
    }
  );
}
let accounts: Record<string, { id: string; email: string }>;
let linked: { conversation_id: string; store_name: string };
test.beforeAll(() => {
  accounts = JSON.parse(fixture('seed').trim().split('\n').at(-1)!);
  linked = JSON.parse(fixture('notifications').trim().split('\n').at(-1)!);
});
test.afterAll(() => {
  fixture('cleanup');
});
test.afterEach(async ({ context }) => {
  for (const cookie of await context.cookies())
    if (cookie.name === 'anonymous_session')
      guestHashes.add(createHash('sha256').update(cookie.value).digest('hex'));
});

test('real inbox pagination, saved preferences, conflict recovery and safe conversation link', async ({
  page,
  context,
}) => {
  await context.route('**/*', async (route) => {
    if (new URL(route.request().url()).origin !== 'http://127.0.0.1:3011') await route.abort();
    else await route.continue();
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, '__pushPrompts', { value: 0, writable: true });
    Object.defineProperty(Notification, 'requestPermission', {
      configurable: true,
      value: async () => {
        (window as unknown as { __pushPrompts: number }).__pushPrompts += 1;
        return 'denied';
      },
    });
  });
  await page.goto('/notifications');
  await expect(page.getByRole('heading', { name: 'Sign in to view notifications' })).toBeVisible();
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts.buyer.email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3011/');
  await page.goto('/notifications');
  await expect(page.getByRole('button', { name: 'All 28', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Unread 28', exact: true })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(25);
  await expect(page.getByText('Private other inbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('Page 2', { exact: true })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(3);
  await page.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(25);

  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  await expect(page.getByLabel('Email updates', { exact: true })).toBeChecked();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __pushPrompts: number }).__pushPrompts))
    .toBe(0);
  const register = page.getByRole('button', { name: 'Register this browser', exact: true });
  await expect(register).toBeEnabled();
  await register.click();
  await expect(page.getByText('Notifications were not enabled.', { exact: false })).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { __pushPrompts: number }).__pushPrompts)
  ).toBe(1);
  // Simulate the push-service boundary while keeping our registration API real.
  await page.evaluate(async () => {
    const key = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
      'deriveBits',
    ]);
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key.publicKey));
    const encode = (bytes: Uint8Array) =>
      btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    const payload = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/synthetic-browser-' + crypto.randomUUID(),
      keys: { p256dh: encode(raw), auth: encode(crypto.getRandomValues(new Uint8Array(16))) },
    };
    let active = false;
    const subscription = {
      toJSON: () => payload,
      unsubscribe: async () => {
        active = false;
        return true;
      },
    };
    Object.defineProperty(Notification, 'requestPermission', {
      configurable: true,
      value: async () => {
        (window as unknown as { __pushPrompts: number }).__pushPrompts += 1;
        return 'granted';
      },
    });
    Object.defineProperty(PushManager.prototype, 'getSubscription', {
      configurable: true,
      value: async () => (active ? subscription : null),
    });
    Object.defineProperty(PushManager.prototype, 'subscribe', {
      configurable: true,
      value: async (options: PushSubscriptionOptionsInit) => {
        if (!options.userVisibleOnly || !options.applicationServerKey)
          throw new Error('Missing explicit push options');
        active = true;
        return subscription;
      },
    });
  });
  await register.click();
  await expect(
    page.getByRole('status').filter({ hasText: 'This browser is registered.' })
  ).toBeVisible();
  expect((await (await page.request.get('/api/v1/notifications/push')).json()).registered).toBe(
    true
  );
  await page.getByRole('button', { name: 'Reset browser notifications', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Browser notifications reset.' })
  ).toBeVisible();
  expect((await (await page.request.get('/api/v1/notifications/push')).json()).registered).toBe(
    false
  );
  await page.getByLabel('In-app updates', { exact: true }).uncheck();
  await page.getByLabel('Email updates', { exact: true }).uncheck();
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Preferences saved.' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Preferences', exact: true }).click();
  await expect(page.getByLabel('Email updates', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('In-app updates', { exact: true })).not.toBeChecked();
  if (process.env.MARTSPLAZA_BROWSER_SCREENSHOT_DIR) {
    await page.screenshot({
      path: resolve(
        process.env.MARTSPLAZA_BROWSER_SCREENSHOT_DIR,
        'e05-notification-preferences.png'
      ),
    });
  }

  const other = await context.newPage();
  await other.goto('/notifications');
  await other.getByRole('button', { name: 'Preferences', exact: true }).click();
  await expect(other.getByLabel('Email updates', { exact: true })).not.toBeChecked();
  // Simulate a preference change from another client without refreshing this tab's draft.
  const changed = await page.evaluate(async () => {
    const latest = await (await fetch('/api/v1/notifications/preferences')).json();
    const csrf = await (await fetch('/api/v1/auth/csrf')).json();
    return (
      await fetch('/api/v1/notifications/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf.csrf_token },
        body: JSON.stringify({
          in_app: latest.in_app,
          email: true,
          expected_revision: latest.revision,
        }),
      })
    ).status;
  });
  expect(changed).toBe(200);
  await other.getByRole('button', { name: 'Save preferences', exact: true }).click();
  await expect(other.getByRole('alert').filter({ hasText: 'Could not save.' })).toBeVisible();
  await other.getByRole('button', { name: 'Reload preferences', exact: true }).click();
  await expect(other.getByLabel('Email updates', { exact: true })).toBeChecked();
  await other.close();
  await page.getByRole('button', { name: 'Close preferences', exact: true }).click();

  await page.getByRole('button', { name: 'Mark as read', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Unread 27', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'View update', exact: false }).click();
  await expect(page).toHaveURL(new RegExp('/messages\\?conversation_id=' + linked.conversation_id));
  await expect(
    page.getByRole('button').filter({ has: page.getByText(linked.store_name, { exact: true }) })
  ).toBeVisible();
  await page.goto('/notifications');
  await page.getByRole('button', { name: 'Mark all as read', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unread 0', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Unread 0', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'You’re all caught up.' })).toBeVisible();
  await page.getByRole('button', { name: 'View all updates', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(25);
});
