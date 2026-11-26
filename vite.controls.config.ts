import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  root: 'e2e/fixtures/shared-controls',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 3017, strictPort: true, fs: { allow: ['.'] } },
});
