import type { MetadataRoute } from 'next';
import { indexingEnabled, publicURL } from '@/lib/server/site';

export default function robots(): MetadataRoute.Robots {
  if (!indexingEnabled()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/account',
        '/seller',
        '/create-store',
        '/add-product',
        '/messages',
        '/conversations',
        '/notifications',
        '/orders',
        '/cart',
        '/dispatch',
        '/saved',
        '/support',
        '/login',
        '/register',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/verify-link',
        '/verify-successful',
        '/callback',
        '/check-email',
        '/sign-up',
        '/user-type',
        '/inventory',
        '/selling-preferences',
        '/fulfilment',
        '/promotions',
        '/discovery-location',
      ],
    },
    sitemap: publicURL('/sitemap.xml'),
  };
}
