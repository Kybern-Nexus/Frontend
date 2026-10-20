// /** @type {import('next').NextConfig} */
// const nextConfig = {};

// export default nextConfig;

// next.config.mjs
export default {
  output: 'standalone',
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
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'pub-e6f8e76d3f924377a7a869cd25ef8780.r2.dev',
        pathname: '/**',
      },
    ],
  },
};
