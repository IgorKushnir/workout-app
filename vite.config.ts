import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the app from /<repo-name>/.
const base = '/workout-app/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // A new version waits until every tab of the app is closed, so an update
      // never reloads the page during a workout.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      manifest: {
        name: 'Workout Timer',
        short_name: 'Workout',
        description: 'Timed workout sessions',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#111316',
        theme_color: '#111316',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webmanifest}'],
      },
    }),
  ],
});
