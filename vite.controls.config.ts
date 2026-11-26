import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  root: 'e2e/fixtures/shared-controls',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 3017, strictPort: true, fs: { allow: ['.'] } },
});
