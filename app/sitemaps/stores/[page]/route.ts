import { indexingEnabled, publicURL } from '@/lib/server/site';
import { storePath } from '@/lib/store-url';
import { storeInventory, urlset } from '@/lib/server/sitemap';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, { params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  if (!/^[1-9][0-9]{0,4}\.xml$/.test(page)) return new Response(null, { status: 404 });
  const number = Number(page.slice(0, -4));
  if (number > 49999) return new Response(null, { status: 404 });
  if (!indexingEnabled()) return urlset([]);
  const { items } = await storeInventory(number);
  if (!items.length) return new Response(null, { status: 404 });
  return urlset(items.map((item) => publicURL(storePath(item))!));
}
