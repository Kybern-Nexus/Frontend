// /** @type {import('next').NextConfig} */
// const nextConfig = {};

// next.config.mjs
const isVinext = process.argv.some((arg) => arg.includes('vite') || arg.includes('vinext'));

const nextConfig = {
  ...(isVinext ? {} : { output: 'standalone' }),
  experimental: {
    agentUpgrade: 'security',
  },
  async redirects() {
    return [
      '/explore',
      '/home',
      '/store-setup',
      '/seller/create-store',
      '/store-logo',
      '/store',
      '/conversations',
    ].map((source) => ({
      source,
      destination:
        source === '/conversations'
          ? '/messages'
          : source === '/store'
            ? '/seller'
            : ['/explore', '/home'].includes(source)
              ? '/'
              : '/create-store',
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-420df343c2ad463390d229a79de4ccd4.r2.dev',
      },
    ],
  },
};

export default nextConfig;
