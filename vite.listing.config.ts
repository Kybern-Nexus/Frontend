import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const file = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  define: { 'process.env': '{}' },
  resolve: {
    alias: [
      { find: 'next/navigation', replacement: file('./e2e/fixtures/review-fixes/navigation.ts') },
      { find: 'next/image', replacement: file('./e2e/fixtures/listing/image.tsx') },
      { find: '@', replacement: file('.') },
    ],
  },
  root: 'e2e/fixtures/listing',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 3021, strictPort: true, fs: { allow: ['.'] } },
});
