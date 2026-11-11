import { test, expect, type Page, type Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
const run = randomUUID();
const backend = resolve(process.cwd(), '../Backend');
function fixture(mode: string) {
  return execFileSync(
    resolve(backend, '.venv/bin/python'),
    [resolve(backend, 'scripts/browser_verification.py'), mode, run],
    { cwd: backend, encoding: 'utf8' }
  )
    .trim()
    .split('\n')
    .at(-1)!;
}
let accounts: Record<string, { email: string }>;
let store: { product_id: string };
test.beforeAll(() => {
  accounts = JSON.parse(fixture('seed'));
  store = JSON.parse(fixture('web'));
});
test.afterAll(() => {
  fixture('cleanup');
});
async function signIn(page: Page, actor: string) {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(accounts[actor].email);
  await page.getByLabel('Password', { exact: true }).fill('SyntheticBrowserPassword!123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login$/);
}
async function contained(page: Page, dialog: Locator) {
  await expect(dialog).toBeVisible();
  for (const key of [
    'Tab',
    'Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Tab',
    'Tab',
    'Tab',
    'Tab',
    'Tab',
    'Tab',
    'Tab',
    'Tab',
  ]) {
    await page.keyboard.press(key);
    expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  }
}

for (const width of [320, 390, 1440])
  test(`offer modal keeps focus and restores its trigger at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/product/' + store.product_id);
    const trigger = page.getByRole('button', { name: 'Talk price with Marts', exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Make an Offer', exact: true });
    expect(await dialog.evaluate((node) => node.matches(':modal'))).toBe(true);
    await expect(
      dialog.getByRole('button', { name: 'Close offer dialog', exact: true })
    ).toBeFocused();
    // Attempting to focus a real background control cannot escape a native modal.
    await trigger.evaluate((node: HTMLElement) => node.focus());
    expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
    await contained(page, dialog);
    expect(
      await dialog.locator(':scope > div').evaluate((node) => node.scrollWidth <= node.clientWidth)
    ).toBe(true);
    if (process.env.MARTSPLAZA_BROWSER_EVIDENCE_DIR)
      await page.screenshot({
        path: resolve(
          process.env.MARTSPLAZA_BROWSER_EVIDENCE_DIR,
          `r01-offer-keyboard-${width}.png`
        ),
      });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.mouse.click(2, 2);
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

test('deal review traps focus without accepting and restores its named trigger', async ({
  page,
}) => {
  await signIn(page, 'buyer');
  await page.goto('/product/' + store.product_id);
  await page.getByRole('button', { name: 'Talk price with Marts', exact: true }).click();
  await page.getByPlaceholder('e.g 10,000', { exact: true }).fill('9000');
  await page.getByRole('button', { name: 'Submit Offer', exact: true }).click();
  await expect(page).toHaveURL(/\/messages\?conversation_id=/);
  await page.getByRole('button', { name: '🤝 View Deal & Offers', exact: true }).click();
  await page.getByRole('button', { name: 'Request price offer', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Review deal summary', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: '💬 Back to Chat', exact: true }).click();
  const trigger = page.getByRole('button', { name: 'Review deal', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Review your deal', exact: true });
  expect(await dialog.evaluate((node) => node.matches(':modal'))).toBe(true);
  await expect(
    dialog.getByRole('button', { name: 'Accept deal & add to bag', exact: true })
  ).toBeDisabled();
  await contained(page, dialog);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  const cid = new URL(page.url()).searchParams.get('conversation_id');
  const detail = await (await page.request.get('/api/v1/conversations/' + cid)).json();
  const state = await (
    await page.request.get(
      '/api/v1/conversations/negotiations/' + detail.negotiations[0].id + '/offers'
    )
  ).json();
  expect(state.agreement).toBeNull();
});

test('merchant dialogs retain keyboard access and Escape cannot discard an uncertain stock movement', async ({
  page,
}) => {
  await signIn(page, 'merchant');
  const availability = page.getByRole('button', { name: 'Manage availability', exact: true });
  await availability.click();
  const preferences = page.getByRole('dialog', {
    name: 'Your availability, clearly set',
    exact: true,
  });
  expect(await preferences.evaluate((node) => node.matches(':modal'))).toBe(true);
  await contained(page, preferences);
  await page.keyboard.press('Escape');
  await expect(preferences).toHaveCount(0);
  await expect(availability).toBeFocused();
  await page.goto('/inventory');
  const before = (await (await page.request.get('/api/v1/catalog/merchant/products')).json()).items;
  const trigger = page.getByRole('button', { name: 'Record stock movement', exact: true }).first();
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Record stock movement', exact: true });
  await contained(page, dialog);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  const commands: string[] = [];
  let variant = '';
  await page.route('**/api/v1/catalog/merchant/variants/*/movements', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    commands.push(route.request().postDataJSON().command_id);
    variant = route.request().url().split('/').at(-2)!;
    if (commands.length === 1) {
      const committed = await route.fetch();
      expect(committed.status()).toBe(201);
      await route.abort('failed');
    } else await route.continue();
  });
  await dialog.getByRole('button', { name: 'Record movement', exact: true }).click();
  expect(commands).toHaveLength(0);
  await expect(dialog.getByLabel('Reason', { exact: true })).toBeFocused();
  await dialog.getByLabel('Reason', { exact: true }).fill('Synthetic keyboard recovery');
  await dialog.getByRole('button', { name: 'Record movement', exact: true }).click();
  await expect(dialog).toContainText('The stock change is not confirmed.');
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.mouse.click(2, 2);
  await expect(dialog).toBeVisible();
  await contained(page, dialog);
  await dialog.getByRole('button', { name: 'Retry same movement', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(commands).toHaveLength(2);
  expect(new Set(commands).size).toBe(1);
  const after = (await (await page.request.get('/api/v1/catalog/merchant/products')).json()).items;
  const find = (products: { variants: { id: string; on_hand_base: string }[] }[]) =>
    products.flatMap((p) => p.variants).find((v) => v.id === variant)!;
  expect(Number(find(after).on_hand_base)).toBe(Number(find(before).on_hand_base) + 1);
});
