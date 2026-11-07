import 'server-only';
import type { Metadata } from 'next';
import { parseSiteOrigin, canIndex, canonicalURL } from '@/lib/site-config';

/** Trusted deployment setting; never derive canonical URLs from request headers. */
export function siteOrigin(): URL | null {
  return parseSiteOrigin(process.env.SITE_ORIGIN);
}
export function indexingEnabled(): boolean {
  return canIndex(siteOrigin(), process.env.SITE_INDEXING_ENABLED);
}
export function publicURL(path: string): string | undefined {
  return canonicalURL(siteOrigin(), path);
}
export const privateMetadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};
