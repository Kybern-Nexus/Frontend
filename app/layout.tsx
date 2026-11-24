import type { Metadata } from 'next';
import { siteOrigin, indexingEnabled } from '@/lib/server/site';
import { Plus_Jakarta_Sans, Poppins, Inter } from 'next/font/google';
import { PrimeReactProvider } from 'primereact/api';
import { AuthProviderWithQueryClient } from '../context/authContext';
import { RegistrationProvider } from '../context/registrationContext';
import MobileNavBar from '@/components/navigation/MobileNavBar';
import { ToastContainer } from 'react-toastify';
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
  title: 'MartsPlaza',
  description:
    'Discover independent stores, talk price with Marts, and shop directly with merchants on MartsPlaza.',
  metadataBase: siteOrigin(),
  robots: { index: indexingEnabled(), follow: indexingEnabled() },
  openGraph: { siteName: 'MartsPlaza', type: 'website' },
  icons: {
    icon: '/favicon.ico',
  },
};
import { ThemeProvider } from '@/components/theme/ThemeProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${poppins.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" type="image/png" href="/favicon.png" />
      </head>
      <body className="jakarta bg-[var(--paper)] text-[var(--ink)] antialiased transition-colors duration-200">
        <ThemeProvider>
          <PrimeReactProvider>
            <AddProductProviderWithQueryClient>
              <StoreProviderWithQueryClient>
                <RegistrationProvider>
                  <AuthProviderWithQueryClient>
                    {children}
                    <MobileNavBar />
                    <ToastContainer
                      limit={1}
                      position="top-right"
                      autoClose={3000}
                      hideProgressBar={false}
                      newestOnTop={true}
                      closeOnClick
                      pauseOnFocusLoss
                      draggable
                      pauseOnHover
                    />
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
