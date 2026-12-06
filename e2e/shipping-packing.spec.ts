import { expect, test, type Page } from '@playwright/test';
const first = '11111111-1111-4111-8111-111111111111';
const second = '22222222-2222-4222-8222-222222222222';
const third = '33333333-3333-4333-8333-333333333333';
const profile = (id: string, name: string, count = false) => ({
  id,
  name,
  category_id: 1,
  quantity_kind: count ? 'count' : 'measure',
  base_unit: count ? 'item' : 'kg',
  content_weight_kg_per_base: count ? '0.5' : '1',
  packs: [
    {
      capacity: '10',
      tare_weight_kg: '0.05',
      dimensions_cm: { length: '30', width: '20', height: '10' },
    },
  ],
});
async function setup(page: Page, legacy = false) {
  let saved: Record<string, unknown> | null = null;
  const data = {
    revision: 0,
    origin: {
      recipient: 'Merchant',
      phone: '08030000001',
      line: '10 Synthetic Market Road',
      city: 'Akure',
      state: 'Ondo',
      country: 'NG',
    },
    profiles: [
      profile(first, 'Rice pouch'),
      profile(second, 'Rice box'),
      profile(third, 'Clothing box', true),
    ],
    assignments: [],
    default_profile_ids: [],
    variants: [
      {
        variant_id: 'internal-rice',
        name: 'Rice · Standard',
        quantity_kind: 'measure',
        base_unit: 'kg',
      },
    ],
  };
  if (legacy) data.profiles[0].content_weight_kg_per_base = '0.5';
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/csrf')) return route.fulfill({ json: { csrf_token: 'synthetic' } });
    if (path.endsWith('/shipping/categories'))
      return route.fulfill({ json: { categories: [{ id: 1, name: 'Food and general goods' }] } });
    if (path.endsWith('/shipping/settings')) {
      if (route.request().method() === 'PUT') saved = route.request().postDataJSON();
      return route.fulfill({ json: data });
    }
    throw new Error('Unexpected API call');
  });
  await page.goto('/shipping-settings');
  return () => saved;
}

test('merchant explicitly selects a measured default without fabricated packing', async ({
  page,
}) => {
  const saved = await setup(page);
  await expect(page.getByText(/we never guess parcel measurements/)).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Rice · Standard' })).toContainText(
    'Delivery unavailable'
  );
  const weight = page.getByLabel('Content weight (kg) per kg', { exact: true }).first();
  await expect(weight).toHaveValue('1');
  await expect(weight).toHaveAttribute('readonly', '');
  await page.getByRole('checkbox', { name: 'Use Rice pouch as default for kg products' }).check();
  await expect(page.getByRole('combobox', { name: 'Rice · Standard' })).toContainText(
    'Use confirmed store default'
  );
  await page.getByRole('button', { name: 'Save shipping settings' }).click();
  await expect.poll(saved).toMatchObject({ default_profile_ids: [first], assignments: [] });
  await expect(page.getByText(/internal-rice/)).toHaveCount(0);
});

test('only one confirmed default per unit survives switching and profile removal', async ({
  page,
}) => {
  const saved = await setup(page);
  const rice = page.getByRole('checkbox', { name: 'Use Rice pouch as default for kg products' });
  const box = page.getByRole('checkbox', { name: 'Use Rice box as default for kg products' });
  const clothes = page.getByRole('checkbox', {
    name: 'Use Clothing box as default for item products',
  });
  await rice.check();
  await clothes.check();
  await box.check();
  await expect(rice).not.toBeChecked();
  await expect(box).toBeChecked();
  await expect(clothes).toBeChecked();
  await page.getByRole('button', { name: 'Remove profile' }).nth(1).click();
  await expect(page.getByRole('combobox', { name: 'Rice · Standard' })).toContainText(
    'Delivery unavailable'
  );
  await page.getByRole('button', { name: 'Save shipping settings' }).click();
  await expect.poll(saved).toMatchObject({ default_profile_ids: [third] });
});

test('legacy underdeclared mass is visibly corrected before merchant saves', async ({ page }) => {
  const saved = await setup(page, true);
  await expect(page.getByText(/Mass-based content weights have been corrected/)).toBeVisible();
  await expect(page.getByLabel('Content weight (kg) per kg', { exact: true }).first()).toHaveValue(
    '1'
  );
  await page.getByRole('button', { name: 'Save shipping settings' }).click();
  await expect
    .poll(
      () =>
        (saved()?.profiles as { content_weight_kg_per_base: string }[] | undefined)?.[0]
          .content_weight_kg_per_base
    )
    .toBe('1');
});
