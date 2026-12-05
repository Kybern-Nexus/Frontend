import 'server-only';
import { backendURL } from './backend';

export const STORE_SITEMAP_SIZE = 1000;
export async function publicInventory(
  kind: 'stores' | 'products',
  page: number,
  size = STORE_SITEMAP_SIZE
) {
  const result = await fetch(backendURL(`/api/v1/catalog/seo/${kind}?page=${page}&size=${size}`), {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok) throw new Error('Public sitemap inventory unavailable');
  const body = await result.json();
  if (
    !Number.isSafeInteger(body.total) ||
    body.total < 0 ||
    body.page !== page ||
    body.size !== size ||
    !Array.isArray(body.items) ||
    body.items.length > size ||
    body.items.some(
      (item: { id?: unknown }) =>
        typeof item.id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id)
    )
  )
    throw new Error('Invalid public sitemap inventory');
  return body as {
    items: { id: string; slug?: string }[];
    total: number;
    page: number;
    size: number;
  };
}
export const storeInventory = (page: number, size = STORE_SITEMAP_SIZE) =>
  publicInventory('stores', page, size);
export function xmlResponse(body: string) {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>${body}`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
export function escapeXML(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
export function urlset(urls: string[]) {
  return xmlResponse(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${escapeXML(url)}</loc></url>`).join('')}</urlset>`
  );
}
