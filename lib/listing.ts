/** Seller-facing names and exact listing values; codes never stand in for option names. */
import type { Product } from '@/components/products/ProductControls';
import { available } from './merchant-catalog';
export type VariantPhoto = {
  id?: string;
  url: string;
  file?: File;
};

export type ListingVariant = {
  key: string;
  id?: string;
  sku: string;
  name: string;
  price: string;
  stock: string;
  attributes: Record<string, string>;
  version?: number;
  active: boolean;
  isDefault?: boolean;
  photos?: VariantPhoto[];
  priceOverride: boolean;
  minimumOverride: boolean;
  minimum: string;
};
export const codeHelp = 'An optional unique code used to identify and track your product.';
export const stockHelp = 'How many of this product do you currently have available for sale?';
export const priceHelp = 'The amount customers will pay for this product.';
export const variationHelp =
  'Different versions of your product, such as colours, sizes or flavours.';
export function variationName(attributes: Record<string, string>): string {
  const name =
    attributes.option ||
    Object.entries(attributes)
      .filter(([key]) => key !== 'option')
      .map(([, v]) => v)
      .join(' / ');
  return !name || name === 'Standard' ? 'Default' : name;
}
export function freshVariation(key = 'new-default'): ListingVariant {
  return {
    key,
    sku: '',
    name: 'Default',
    price: '',
    stock: '0',
    attributes: { option: 'Default' },
    active: true,
    isDefault: false,
    photos: [],
    priceOverride: false,
    minimumOverride: false,
    minimum: '',
  };
}
export function listingVariants(product: Product | null): ListingVariant[] {
  if (!product) return [{ ...freshVariation(), isDefault: true }];
  const defId = product.default_variant_id ?? product.variants[0]?.id;
  const rows = product.variants.map((v, idx) => ({
    key: v.id,
    id: v.id,
    sku: v.sku,
    name: variationName(v.attributes),
    price: (v.asking_price_minor / 100).toFixed(2),
    stock: available(v.on_hand_base, v.reserved_base),
    attributes: { ...v.attributes },
    version: v.version,
    active: v.active,
    isDefault: Boolean(v.is_default || (defId ? v.id === defId : idx === 0)),
    photos: (v.images ?? []).map((img) => ({ id: img.id, url: img.url })),
    priceOverride: v.asking_price_override_minor !== null,
    minimumOverride: v.private_minimum_minor !== null,
    minimum: v.private_minimum_minor === null ? '' : (v.private_minimum_minor / 100).toFixed(2),
  }));
  return rows.some((v) => v.active) ? rows : [...rows, { ...freshVariation(), isDefault: true }];
}
export function hasProductOptions(rows: ListingVariant[]) {
  const active = rows.filter((v) => v.active);
  return (
    active.length > 1 ||
    active.some(
      (v) => v.name !== 'Default' || Object.keys(v.attributes).some((k) => k !== 'option')
    )
  );
}
export function combinations(groups: { name: string; values: string }[]): Record<string, string>[] {
  let result: Record<string, string>[] = [{}];
  const names = new Set<string>();
  for (const group of groups) {
    const name = group.name.trim().toLowerCase();
    const values = group.values
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (
      !name ||
      name === 'option' ||
      name.length > 60 ||
      !values.length ||
      values.some((v) => v.length > 200)
    )
      throw Error('Enter an option name and its choices, such as Colour: Black, White.');
    if (names.has(name) || new Set(values.map((v) => v.toLowerCase())).size !== values.length)
      throw Error('Each option name and choice should appear only once.');
    names.add(name);
    if (names.size > 31 || result.length * values.length > 100)
      throw Error('Create up to 100 combinations at a time. Add fewer choices and try again.');
    result = result.flatMap((row) => values.map((value) => ({ ...row, [name]: value })));
  }
  if (!groups.length) throw Error('Add an option name and its choices first.');
  return result.map((row) => {
    const option = Object.values(row).join(' / ');
    if (option.length > 200) throw Error('Please shorten the names for this product option.');
    return { ...row, option };
  });
}
export function listingError(detail: unknown, fallback: string): string {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const error = detail[0];
    const field = String(error?.loc?.at(-1) ?? '');
    if (field === 'sku') return 'This product code must be no more than 80 characters.';
    if (['quantity', 'available_quantity'].includes(field))
      return 'Please enter how many items you have available.';
    if (field.includes('price') || field.includes('minimum_minor'))
      return 'Please enter a valid selling price or minimum price.';
    if (field === 'name') return 'Please enter a name for this product option.';
  }
  return fallback;
}
