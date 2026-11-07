import { indexingEnabled, publicURL } from '@/lib/server/site';
import { publicInventory, STORE_SITEMAP_SIZE, xmlResponse, escapeXML } from '@/lib/server/sitemap';
export const dynamic = 'force-dynamic';
export async function GET() {
  const urls: string[] = [];
  if (indexingEnabled()) {
    urls.push(publicURL('/sitemaps/home.xml')!);
    for (const kind of ['stores', 'products'] as const) {
      const { total } = await publicInventory(kind, 1, 1);
      const pages = Math.ceil(total / STORE_SITEMAP_SIZE);
      if (urls.length + pages > 50000)
        throw new Error('Sitemap index requires further partitioning');
      for (let page = 1; page <= pages; page++) {
        urls.push(publicURL(`/sitemaps/${kind}/${page}.xml`)!);
      }
    }
  }
  return xmlResponse(
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<sitemap><loc>${escapeXML(url)}</loc></sitemap>`).join('')}</sitemapindex>`
  );
}
