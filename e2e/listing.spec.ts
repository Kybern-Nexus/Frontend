import { test, expect, type Page } from '@playwright/test';
import { createRequire } from 'node:module';
import type { Product } from '../components/products/ProductControls';
const require = createRequire(import.meta.url);
const pid = '11111111-1111-4111-8111-111111111111';
function existing(): Product {
  return {
    id: pid,
    name: 'Everyday Shirt',
    description: 'Soft cotton shirt',
    category: "Fashion & Apparel > Men's Clothing",
    state: 'published',
    image_url: null,
    images: [],
    quantity_kind: 'count',
    base_unit: 'item',
    price_basis_quantity: '1',
    asking_price_minor: 1000000,
    private_minimum_minor: 800000,
    negotiable: true,
    version: 1,
    variants: [
      {
        id: '22222222-2222-4222-8222-222222222222',
        sku: 'SHIRT-BLACK',
        attributes: { colour: 'Black', option: 'Black', material: 'Cotton' },
        asking_price_minor: 700000,
        asking_price_override_minor: 700000,
        private_minimum_minor: 600000,
        effective_private_minimum_minor: 600000,
        on_hand_base: '10',
        reserved_base: '2',
        active: true,
        version: 1,
        units: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            name: 'item',
            description: '',
            base_units_per_unit: '1',
            minimum_quantity: '1',
            increment: '1',
            active: true,
          },
        ],
      },
    ],
  };
}
async function server(
  page: Page,
  initial?: Product,
  options: { stockConflict?: boolean; duplicateCode?: boolean } = {}
) {
  let product = initial ? structuredClone(initial) : null;
  const writes: { path: string; method: string; body: Record<string, unknown> }[] = [];
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname,
      method = request.method();
    if (path === '/api/v1/auth/csrf')
      return route.fulfill({ json: { csrf_token: 'synthetic-csrf' } });
    if (path === '/api/v1/store/store')
      return route.fulfill({ json: { data: { store_name: 'Ada’s Shop' } } });
    if (method === 'GET') return route.fulfill({ json: product });
    const body = request.postDataJSON() as Record<string, unknown>;
    writes.push({ path, method, body });
    if (path === '/api/v1/catalog/merchant/products' && method === 'POST') {
      product = {
        ...existing(),
        ...body,
        id: pid,
        version: 1,
        variants: [],
        images: [],
        state: 'draft',
      } as Product;
      return route.fulfill({ json: product });
    }
    if (!product) throw Error('Unexpected write without product');
    if (path === `/api/v1/catalog/merchant/products/${pid}`) {
      expect(body.expected_version).toBe(product.version);
      Object.assign(product, body, { version: product.version + 1 });
      return route.fulfill({ json: product });
    }
    if (path.endsWith('/variants')) {
      expect(body.expected_product_version).toBe(product.version);
      const v = {
        ...existing().variants[0],
        ...body,
        id: crypto.randomUUID(),
        sku: body.sku || `MP-AUTO-${product.variants.length}`,
        on_hand_base: '0',
        reserved_base: '0',
        active: true,
        version: 1,
        asking_price_override_minor: body.asking_price_minor,
        asking_price_minor: body.asking_price_minor ?? product.asking_price_minor,
        private_minimum_minor: body.private_minimum_minor ?? null,
        effective_private_minimum_minor:
          body.private_minimum_minor ?? product.private_minimum_minor,
        units: (body.units as Record<string, unknown>[]).map((u) => ({
          ...u,
          id: crypto.randomUUID(),
          active: true,
        })),
      } as Product['variants'][number];
      product.variants.push(v);
      product.version++;
      return route.fulfill({ json: { ...v, product_version: product.version } });
    }
    const v = product.variants.find((v) => path.includes(v.id));
    if (!v) throw Error('Unknown variation request');
    expect(body.expected_version).toBe(v.version);
    expect(body.expected_product_version).toBe(product.version);
    if (options.duplicateCode && body.sku)
      return route.fulfill({
        status: 409,
        json: { detail: 'This product code is already in use. Please enter a different one.' },
      });
    if (path.endsWith('/availability')) {
      if (options.stockConflict)
        return route.fulfill({
          status: 409,
          json: {
            detail: 'Stock changed while you were editing. Reload the product before saving.',
          },
        });
      v.on_hand_base = String(Number(v.reserved_base) + Number(body.available_quantity));
      v.version++;
      product.version++;
      return route.fulfill({
        json: { ...v, product_version: product.version, stock_adjusted: true },
      });
    }
    Object.assign(v, body, { version: v.version + 1 });
    product.version++;
    return route.fulfill({ json: { ...v, product_version: product.version } });
  });
  return { writes, product: () => product };
}
async function fillNew(page: Page, quantity = '10') {
  await page.goto('/');
  await page.getByLabel('Product name *', { exact: true }).fill('Everyday Shoes');
  await page.getByRole('combobox', { name: /^Category/ }).click();
  await page.getByRole('option', { name: 'Fashion & Apparel', exact: true }).click();
  await page.getByRole('combobox', { name: /^Subcategory/ }).click();
  await page.getByRole('option', { name: 'Shoes & Footwear', exact: true }).click();
  await page.getByLabel('Selling Price (₦)', { exact: true }).fill('10000');
  await page.getByLabel('Available Quantity', { exact: true }).fill(quantity);
  await page.getByLabel('Your lowest selling price', { exact: false }).fill('8000');
}
const publish = (page: Page) =>
  page.getByRole('button', { name: /Publish product|Save published product/ });

test('simple listing publishes without a code or variation configuration', async ({
  page,
}, info) => {
  const api = await server(page);
  await fillNew(page);
  await expect(
    page.getByRole('radio', { name: 'No, my product has only one option.' })
  ).toBeChecked();
  await expect(page.getByLabel('Product Code (Optional)', { exact: true })).not.toBeVisible();
  await expect(page.getByLabel('Product Variation', { exact: true })).toHaveCount(0);
  await page.screenshot({
    path: `/tmp/martsplaza-listing-after-${info.project.name}.png`,
    fullPage: true,
  });
  await publish(page).click();
  await expect.poll(() => api.product()?.state).toBe('published');
  const creation = api.writes.find((w) => w.path.endsWith('/variants'))!;
  expect(creation.body.sku).toBeUndefined();
  expect(creation.body.attributes).toEqual({ option: 'Default' });
  expect(api.product()?.variants[0].on_hand_base).toBe('10');
  expect(api.writes.find((w) => w.path.endsWith('/availability'))?.body.available_quantity).toBe(
    '10'
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  ).toBeTruthy();
});

test('zero quantity remains visibly out of stock and creates no fictitious stock', async ({
  page,
}) => {
  const api = await server(page);
  await fillNew(page, '0');
  await expect(page.getByText(/Out of stock. Customers cannot buy/)).toBeVisible();
  await publish(page).click();
  await expect.poll(() => api.product()?.state).toBe('published');
  expect(api.product()?.variants[0].on_hand_base).toBe('0');
  expect(api.writes.filter((w) => w.path.endsWith('/availability'))).toHaveLength(0);
});

test('colour and size combinations get independent quantities and optional codes', async ({
  page,
}) => {
  const api = await server(page);
  await fillNew(page, '0');
  await page.getByRole('radio', { name: 'Yes, my product has different options.' }).check();
  await page.getByText('Create colour, size or flavour combinations', { exact: true }).click();
  await page.getByLabel('Option name', { exact: true }).fill('Colour');
  await page.getByLabel('Choices', { exact: true }).fill('Black, White');
  await page.getByRole('button', { name: 'Add another option type' }).click();
  await page.getByLabel('Option name', { exact: true }).nth(1).fill('Size');
  await page.getByLabel('Choices', { exact: true }).nth(1).fill('Small, Large');
  await page.getByRole('button', { name: 'Create combinations', exact: true }).click();
  await expect(page.getByLabel('Available Quantity', { exact: true })).toHaveCount(4);
  await page.getByLabel('Available Quantity', { exact: true }).nth(0).fill('3');
  await page.getByLabel('Available Quantity', { exact: true }).nth(1).fill('2');
  await publish(page).click();
  await expect.poll(() => api.product()?.state).toBe('published');
  expect(api.product()?.variants).toHaveLength(4);
  expect(new Set(api.product()?.variants.map((v) => v.sku)).size).toBe(4);
  expect(api.product()?.variants[0].attributes).toEqual({
    colour: 'Black',
    size: 'Small',
    option: 'Black / Small',
  });
});

test('editing preserves attributes, codes and price/minimum overrides', async ({ page }) => {
  const product = existing(),
    api = await server(page, product);
  await page.goto(`/?id=${pid}`);
  await expect(page.getByLabel('Available Quantity', { exact: true })).toHaveValue('8');
  await publish(page).click();
  await expect.poll(() => api.writes.filter((w) => w.body.state === 'published').length).toBe(1);
  expect(api.product()?.variants[0].sku).toBe('SHIRT-BLACK');
  expect(api.product()?.variants[0].attributes).toEqual(product.variants[0].attributes);
  expect(api.product()?.variants[0].private_minimum_minor).toBe(600000);
  expect(api.product()?.variants[0].asking_price_override_minor).toBe(700000);
  expect(api.writes.filter((w) => w.path.includes('/merchant/variants/'))).toHaveLength(0);
});

test('existing code and available quantity can be edited without touching held stock', async ({
  page,
}) => {
  const api = await server(page, existing());
  await page.goto(`/?id=${pid}`);
  await page.getByText('Advanced Settings', { exact: true }).click();
  await page.getByLabel(/Product Code \(Optional\)/).fill('MY-SHIRT');
  await page.getByLabel('Available Quantity', { exact: true }).fill('6');
  await publish(page).click();
  await expect.poll(() => api.writes.some((w) => w.path.endsWith('/availability'))).toBeTruthy();
  expect(api.product()?.variants[0].sku).toBe('MY-SHIRT');
  expect(api.product()?.variants[0].on_hand_base).toBe('8');
  expect(api.product()?.variants[0].reserved_base).toBe('2');
});

test('switching to one option requires a choice and safely hides the other option', async ({
  page,
}) => {
  const product = existing();
  product.variants.push({
    ...structuredClone(product.variants[0]),
    id: '44444444-4444-4444-8444-444444444444',
    sku: 'SHIRT-WHITE',
    attributes: { option: 'White', colour: 'White' },
  });
  const api = await server(page, product);
  await page.goto(`/?id=${pid}`);
  await page.getByRole('radio', { name: 'No, my product has only one option.' }).click();
  await expect(page.getByRole('button', { name: 'Keep selected option' })).toBeDisabled();
  await page.getByRole('combobox', { name: 'Product variation to keep' }).click();
  await page.getByRole('option', { name: 'Black', exact: true }).click();
  await page.getByRole('button', { name: 'Keep selected option' }).click();
  await publish(page).click();
  await expect.poll(() => api.product()?.variants[1].active).toBe(false);
  expect(api.product()?.variants).toHaveLength(2);
  expect(api.writes.some((w) => w.method === 'DELETE')).toBe(false);
});

test('friendly validation focuses the field and a stale stock save cannot be blindly replayed', async ({
  page,
}) => {
  const api = await server(page, existing(), { stockConflict: true });
  await page.goto(`/?id=${pid}`);
  await page.getByLabel('Available Quantity', { exact: true }).fill('-1');
  await publish(page).click();
  await expect(page.getByRole('alert')).toContainText('Please enter how many items');
  await expect(page.getByLabel('Available Quantity', { exact: true })).toBeFocused();
  expect(api.writes).toHaveLength(0);
  await page.getByLabel('Available Quantity', { exact: true }).fill('5');
  await publish(page).click();
  await expect(page.getByRole('alert')).toContainText('Stock changed');
  await expect(publish(page)).toBeDisabled();
  await expect(
    page.getByRole('link', { name: 'Reload saved product before continuing' })
  ).toBeVisible();
  expect(api.writes.filter((w) => w.path.endsWith('/availability'))).toHaveLength(1);
});

test('dark mode remains readable, labelled and keyboard accessible', async ({ page }, info) => {
  await server(page);
  await page.goto('/?theme=dark');
  await expect(page.getByLabel('Selling Price (₦)', { exact: true })).toBeVisible();
  await page.getByText('Advanced Settings', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Product Code (Optional)', { exact: true })).toBeVisible();
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const violations = await page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: { run: () => Promise<{ violations: { impact: string; id: string }[] }> };
      }
    ).axe;
    return (await axe.run()).violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  });
  expect(violations).toEqual([]);
  await page.screenshot({
    path: `/tmp/martsplaza-listing-after-dark-${info.project.name}.png`,
    fullPage: true,
  });
});

test('combination validation rejects duplicate choices and excessive batches without adding rows', async ({
  page,
}) => {
  await server(page);
  await fillNew(page, '0');
  await page.getByRole('radio', { name: 'Yes, my product has different options.' }).check();
  await page.getByText('Create colour, size or flavour combinations', { exact: true }).click();
  await page.getByLabel('Option name', { exact: true }).fill('Colour');
  await page.getByLabel('Choices', { exact: true }).fill('Black, black');
  await page.getByRole('button', { name: 'Create combinations', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Each option name and choice should appear only once.'
  );
  await expect(page.getByLabel('Available Quantity', { exact: true })).toHaveCount(1);
  await page
    .getByLabel('Choices', { exact: true })
    .fill(Array.from({ length: 101 }, (_, i) => `Colour ${i}`).join(','));
  await page.getByRole('button', { name: 'Create combinations', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Create up to 100 combinations at a time.');
  await expect(page.getByLabel('Available Quantity', { exact: true })).toHaveCount(1);
});

test('duplicate custom codes are explained before any save request', async ({ page }) => {
  const product = existing();
  product.variants.push({
    ...structuredClone(product.variants[0]),
    id: '44444444-4444-4444-8444-444444444444',
    sku: 'SHIRT-WHITE',
    attributes: { option: 'White' },
  });
  const api = await server(page, product);
  await page.goto('/?id=' + pid);
  await page.locator('summary').filter({ hasText: 'Advanced Settings' }).click();
  const codes = page.getByLabel(/^Product Code \(Optional\)/);
  await codes.nth(1).fill(await codes.nth(0).inputValue());
  await publish(page).click();
  await expect(page.getByRole('alert')).toContainText(
    'This product code is already in use. Please enter a different one.'
  );
  await expect(codes.nth(1)).toBeFocused();
  expect(api.writes).toHaveLength(0);
});
