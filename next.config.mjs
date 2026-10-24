// /** @type {import('next').NextConfig} */
// const nextConfig = {};

// export default nextConfig;

// next.config.mjs
export default {
  output: 'standalone',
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
    remotePatterns: [],
  },
};
