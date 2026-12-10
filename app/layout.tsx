import type { Metadata } from 'next';
import { siteOrigin, indexingEnabled } from '@/lib/server/site';
import { Plus_Jakarta_Sans, Poppins, Inter } from 'next/font/google';
import { PrimeReactProvider } from 'primereact/api';
import { AuthProviderWithQueryClient } from '../context/authContext';
import { RegistrationProvider } from '../context/registrationContext';
import MobileNavBar from '@/components/navigation/MobileNavBar';
import FloatingQuickActions from '@/components/navigation/FloatingQuickActions';
import { ToastViewport } from '@/components/ui/toast-viewport';
import UnreadPolling from '@/components/navigation/UnreadPolling';
import NetworkStatusBanner from '@/components/ui/network-status-banner';
import { StoreProviderWithQueryClient } from '@/context/storeContext';
import { AddProductProviderWithQueryClient } from '@/context/addProductContext';
import 'react-toastify/dist/ReactToastify.css';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
});
const poppins = Poppins({
  weight: ['200', '300', '400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-poppins',
  preload: false,
});
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  preload: false,
});
export const metadata: Metadata = {
  title: {
    default: 'MartsPlaza | Discover, Connect, Buy & Sell in Nigeria',
    template: '%s | MartsPlaza',
  },
  description:
    'MartsPlaza is a Nigerian digital marketplace built around people. Discover products, connect with real stores, shop with confidence and grow your business.',
  applicationName: 'MartsPlaza',
  keywords: [
    'MartsPlaza',
    'MartsPlaza Nigeria',
    'Online marketplace in Nigeria',
    'Nigerian digital marketplace',
    'Social commerce platform in Nigeria',
    'Online shopping in Nigeria',
    'discover local stores',
    'Sell online in Nigeria',
    'marketplace for small businesses',
    'Create an online store in Nigeria',
    'Find local businesses in Nigeria',
    'Online marketplace with price negotiation',
    'E-commerce platform for Nigerian businesses',
  ],
  metadataBase: siteOrigin(),
  alternates: { canonical: '/' },
  robots: {
    index: indexingEnabled(),
    follow: indexingEnabled(),
    googleBot: {
      index: indexingEnabled(),
      follow: indexingEnabled(),
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'MartsPlaza | Discover, Connect, Buy & Sell in Nigeria',
    description:
      'MartsPlaza is a Nigerian digital marketplace built around people. Discover products, connect with real stores, shop with confidence and grow your business.',
    siteName: 'MartsPlaza',
    locale: 'en_NG',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MartsPlaza | Discover, Connect, Buy & Sell in Nigeria',
    description:
      'MartsPlaza is a Nigerian digital marketplace built around people. Discover products, connect with real stores, shop with confidence and grow your business.',
    creator: '@martsplaza',
  },
  icons: {
    icon: '/favicon.ico',
  },
};
import { ThemeProvider } from '@/components/theme/ThemeProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const origin = siteOrigin()?.origin ?? 'https://martsplaza.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: 'MartsPlaza',
        url: `${origin}/`,
        logo: `${origin}/favicon.ico`,
        description:
          'A people-first digital marketplace connecting shoppers, merchants and businesses in Nigeria.',
        slogan: 'Good finds. Real connections.',
        areaServed: { '@type': 'Country', name: 'Nigeria' },
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: `${origin}/`,
        name: 'MartsPlaza',
        publisher: { '@id': `${origin}/#organization` },
        inLanguage: 'en-NG',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${poppins.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" type="image/png" href="/favicon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="jakarta bg-[var(--paper)] text-[var(--ink)] antialiased transition-colors duration-200">
        <ThemeProvider>
          <PrimeReactProvider>
            <AddProductProviderWithQueryClient>
              <StoreProviderWithQueryClient>
                <RegistrationProvider>
                  <AuthProviderWithQueryClient>
                    <NetworkStatusBanner />
                    <UnreadPolling />
                    {children}
                    <FloatingQuickActions />
                    <MobileNavBar />
                    <ToastViewport />
                  </AuthProviderWithQueryClient>
                </RegistrationProvider>
              </StoreProviderWithQueryClient>
            </AddProductProviderWithQueryClient>
          </PrimeReactProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
