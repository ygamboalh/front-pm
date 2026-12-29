import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function appInfoPlugin() {
  return {
    name: 'app-info',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve('dist');

      if (!fs.existsSync(distDir)) return;

      const walk = (dir) =>
        fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
          const full = path.join(dir, entry.name);
          return entry.isDirectory() ? walk(full) : [full];
        });

      let sizeBytes = 0;

      for (const file of walk(distDir)) {
        if (path.basename(file) === 'app-info.json') continue;
        sizeBytes += fs.statSync(file).size;
      }

      const megabytes = sizeBytes / (1024 * 1024);
      const sizeLabel =
        megabytes >= 1
          ? `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(megabytes)} MB`
          : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;

      fs.writeFileSync(
        path.join(distDir, 'app-info.json'),
        JSON.stringify({
          sizeBytes,
          sizeLabel,
          generatedAt: new Date().toISOString(),
        }),
      );
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pm.png', 'splash.png', 'icons/*.png'],
      manifest: {
        name: 'Primera Mano',
        short_name: 'Primera Mano',
        description: 'Tienda en línea Primera Mano Niquero',
        lang: 'es',
        start_url: '/tienda-online',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFD400',
        theme_color: '#FFD400',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precaché del HTML para poder abrir la app en frío sin conexión.
        // Las actualizaciones se aplican con autoUpdate + skipWaiting + la
        // recarga controlada de sw-custom.js.
        globPatterns: [
          '**/*.{js,css,html,svg,png,ico,webp,jpg,jpeg,woff,woff2}',
        ],
        globIgnores: ['sw-custom.js'],
        navigateFallback: 'index.html',
        importScripts: ['sw-custom.js'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/uploads/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pm-store-images',
              expiration: {
                maxEntries: 2500,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
    appInfoPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
  },
});
