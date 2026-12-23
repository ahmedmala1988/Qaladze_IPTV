import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const PWA_MANIFEST = {
  id: '/',
  name: 'Qaladze_IPTV — پەخشی ڕاستەوخۆ، فیلم و زنجیرە',
  short_name: 'Qaladze_IPTV',
  description:
    'ئەپێکی پێشکەوتووی Smart TV و IPTV بۆ کەناڵە کوردی و جیهانییەکان، فیلم و زنجیرە بە فول کوالیتی.',
  start_url: '/',
  scope: '/',
  display: 'standalone' as const,
  display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'] as (
    | 'window-controls-overlay'
    | 'standalone'
    | 'minimal-ui'
  )[],
  orientation: 'any' as const,
  background_color: '#03091E',
  theme_color: '#071A4D',
  lang: 'ckb',
  dir: 'rtl' as const,
  categories: ['entertainment', 'video'],
  prefer_related_applications: false,
  handle_links: 'preferred' as const,
  launch_handler: {
    client_mode: 'focus-existing' as const,
  },
  edge_side_panel: {
    preferred_width: 480,
  },
  icons: [
    {
      src: '/pwa-192x192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/pwa-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/pwa-maskable-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
  screenshots: [
    {
      src: '/screenshots/tv-wide.png',
      sizes: '1280x720',
      type: 'image/png',
      form_factor: 'wide' as const,
      label: 'Qaladze_IPTV Smart TV & Live Channels',
    },
    {
      src: '/screenshots/mobile-narrow.png',
      sizes: '720x1280',
      type: 'image/png',
      form_factor: 'narrow' as const,
      label: 'Qaladze_IPTV Mobile Player & Categories',
    },
  ],
  shortcuts: [
    {
      name: 'Live TV',
      short_name: 'Live TV',
      description: 'Watch live Kurdish and international TV channels',
      url: '/?view=live',
      icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
    },
    {
      name: 'Movies',
      short_name: 'Movies',
      description: 'Browse and stream HD/4K movies',
      url: '/?view=movies',
      icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
    },
    {
      name: 'Favorites',
      short_name: 'Favorites',
      description: 'Open your saved favorite channels and titles',
      url: '/?view=favorites',
      icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
    },
  ],
};

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'inline',
        manifestFilename: 'manifest.json',
        includeAssets: [],
        manifest: PWA_MANIFEST,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['assets/aistudio/IMG_6075*', 'assets/aistudio/image_2a11d8f1*'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
