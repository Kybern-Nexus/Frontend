import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  define: { 'process.env': '{}' },
  resolve: {
    alias: [
      { find: '@/hooks/useAuth', replacement: file('./e2e/fixtures/review-fixes/auth.ts') },
      { find: 'next/navigation', replacement: file('./e2e/fixtures/review-fixes/navigation.ts') },
      {
        find: '@/components/navigation/PlatformHeader',
        replacement: file('./e2e/fixtures/review-fixes/shell-part.tsx'),
      },
      {
        find: '@/components/navigation/PlatformFooter',
        replacement: file('./e2e/fixtures/review-fixes/shell-part.tsx'),
      },
      { find: '@', replacement: file('.') },
    ],
  },
  root: 'e2e/fixtures/review-fixes',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 3019, strictPort: true, fs: { allow: ['.'] } },
});
