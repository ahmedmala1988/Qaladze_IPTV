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
  display_override: [
    'tabbed',
    'window-controls-overlay',
    'standalone',
    'minimal-ui',
  ] as unknown as ('window-controls-overlay' | 'standalone' | 'minimal-ui')[],
  tab_strip: {
    home_tab: {url: '/'},
    new_tab_button: {url: '/?view=live'},
  },
  orientation: 'any' as const,
  background_color: '#03091E',
  theme_color: '#071A4D',
  lang: 'ckb',
  dir: 'rtl' as const,
  categories: ['entertainment', 'video'],
  related_applications: [] as {platform: string; url: string; id?: string}[],
  prefer_related_applications: false,
  handle_links: 'preferred' as const,
  launch_handler: {
    client_mode: 'focus-existing' as const,
  },
  edge_side_panel: {
    preferred_width: 480,
  },
  file_handlers: [
    {
      action: '/?action=open-file',
      accept: {
        'audio/x-mpegurl': ['.m3u'],
        'application/vnd.apple.mpegurl': ['.m3u8'],
        'audio/mpegurl': ['.m3u', '.m3u8'],
      },
    },
  ],
  protocol_handlers: [
    {
      protocol: 'web+qaladze',
      url: '/?import=%s',
    },
    {
      protocol: 'web+iptv',
      url: '/?import=%s',
    },
  ],
  share_target: {
    action: '/',
    method: 'GET' as const,
    params: {
      title: 'title',
      text: 'text',
      url: 'url',
    },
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

const SW_CAPABILITIES_SNIPPET = `
/* Qaladze_IPTV Service Worker Background Sync, Periodic Sync & Push Handlers */
self.addEventListener('sync', function (event) {
  if (event && event.tag === 'qaladze-playlist-sync') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
        clients.forEach(function (client) {
          client.postMessage({ type: 'QALADZE_SYNC_PLAYLISTS' });
        });
      })
    );
  }
});

self.addEventListener('periodicsync', function (event) {
  if (event && event.tag === 'qaladze-playlist-refresh') {
    event.waitUntil(
      caches.open('qaladze-playlists-cache').then(function (cache) {
        return cache.keys().then(function (requests) {
          return Promise.all(
            requests.map(function (req) {
              return fetch(req).then(function (res) {
                if (res && res.ok) {
                  return cache.put(req, res.clone());
                }
              }).catch(function () { return undefined; });
            })
          );
        });
      })
    );
  }
});

self.addEventListener('push', function (event) {
  var payload = {
    title: 'Qaladze_IPTV',
    body: 'کەناڵ و فیلمە نوێیەکان بەردەستن.',
    url: '/',
  };
  if (event && event.data) {
    try {
      var parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload.title = parsed.title || payload.title;
        payload.body = parsed.body || payload.body;
        payload.url = parsed.url || payload.url;
      }
    } catch (_) {
      var text = event.data.text();
      if (text) payload.body = text;
    }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      dir: 'rtl',
      lang: 'ckb',
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
      for (var i = 0; i < clients.length; i++) {
        var client = clients[i];
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
`;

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
          globIgnores: ['assets/aistudio/**'],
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
      // Appends Background Sync, Periodic Sync, and Push Notification handlers to generated dist/sw.js
      {
        name: 'append-sw-capabilities',
        apply: 'build',
        closeBundle: {
          order: 'post',
          handler(error?: Error): void {
            if (error) return;
            const swPath = path.resolve(__dirname, 'dist/sw.js');
            if (fs.existsSync(swPath)) {
              const current = fs.readFileSync(swPath, 'utf8');
              if (!current.includes('qaladze-playlist-sync')) {
                fs.writeFileSync(swPath, current + SW_CAPABILITIES_SNIPPET, 'utf8');
              }
            }
          },
        },
      },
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
