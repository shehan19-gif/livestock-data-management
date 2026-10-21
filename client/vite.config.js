import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on all interfaces so both http://localhost:5173 and
    // http://127.0.0.1:5173 work (Vite's default binds IPv6 ::1 only).
    host: true,
    proxy: {
      // The API is cookie-based, and the deployed backend answers with
      // `Access-Control-Allow-Origin: *` and no `Access-Control-Allow-Credentials`
      // -- a combination browsers reject for requests sent with
      // `credentials: 'include'`. Proxying /api through the dev server makes the
      // call same-origin (localhost -> localhost), so cookies are stored and
      // sent without needing any backend CORS change.
      '/api': {
        target: 'https://livestock-data-management.vercel.app',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});