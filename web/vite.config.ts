import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  server: {
    port: 5173,
    // During local development, proxy /api/* to the FastAPI backend so the
    // frontend never needs a hard-coded backend URL.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },

  build: {
    // Emit source maps for production so stack traces remain readable.
    sourcemap: false,
    // Increase the warning threshold slightly; the bundle is intentionally
    // large because it bundles Lucide icons.
    chunkSizeWarningLimit: 600,
  },
});
