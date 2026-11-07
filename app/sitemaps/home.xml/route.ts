import { indexingEnabled, publicURL } from '@/lib/server/site';
import { urlset } from '@/lib/server/sitemap';
export const dynamic = 'force-dynamic';
export function GET() {
  return urlset(indexingEnabled() ? [publicURL('/')!] : []);
}
