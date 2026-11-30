import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { Features } from 'lightningcss';
import { localApiPlugin } from './server/devApi.js';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApiPlugin(loadEnv(mode, process.cwd(), ''))],
  // Emit RGB fallbacks for Tailwind's OKLCH palette, including CSS variables.
  css: { lightningcss: { include: Features.Colors } },
  build: {
    cssMinify: 'lightningcss',
    cssTarget: ['safari15.4', 'chrome100', 'firefox100']
  },
  server: {
    port: 5173,
    host: true,
    watch: { ignored: ['**/tmp/**'] }
  }
}));
