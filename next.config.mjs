// /** @type {import('next').NextConfig} */
// const nextConfig = {};

// export default nextConfig;

// next.config.mjs
export default {
  output: 'standalone',
  async redirects() {
    return [
      {
        source: '/store-setup',
        destination: '/create-store',
        permanent: true,
      },
      {
        source: '/seller/create-store',
        destination: '/create-store',
        permanent: true,
      },
      {
        source: '/store-logo',
        destination: '/create-store',
        permanent: true,
      },
    ];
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
