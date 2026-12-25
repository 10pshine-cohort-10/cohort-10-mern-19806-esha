import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The API runs on port 4000. The proxy keeps everything on one origin, so the login cookie just works.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } },
  },
});
