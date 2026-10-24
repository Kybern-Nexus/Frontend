import api from '@/config/axiosConfig';
import type { Product } from '@/components/products/ProductControls';
export async function catalogPage(page = 1) {
  return (
    await api.get<{ items: Product[] }>('/api/v1/catalog/merchant/products', {
      params: { page, size: 20 },
    })
  ).data;
}
export async function merchantProduct(id: string) {
  return (await api.get<Product>(`/api/v1/catalog/merchant/products/${id}`)).data;
}
export function units(value: string) {
  if (!/^-?\d+(\.\d{1,6})?$/.test(value))
    throw new Error('Enter an exact quantity with at most six decimal places');
  const [whole, frac = ''] = value.replace('-', '').split('.');
  return (
    (BigInt(whole) * BigInt(1000000) + BigInt(frac.padEnd(6, '0'))) *
    (value.startsWith('-') ? -BigInt(1) : BigInt(1))
  );
}
export function available(onHand: string, reserved: string) {
  const q = units(onHand) - units(reserved);
  return `${q / BigInt(1000000)}${
    q % BigInt(1000000)
      ? '.' +
        String(q % BigInt(1000000))
          .padStart(6, '0')
          .replace(/0+$/, '')
      : ''
  }`;
}
