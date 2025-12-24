// /** @type {import('next').NextConfig} */
// const nextConfig = {};

// export default nextConfig;

// next.config.mjs
export default {
  output: 'standalone',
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
