import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import net from 'node:net';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('ناونیشانی URL نادروستە.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('تەنها پرۆتۆکۆڵی HTTP یان HTTPS ڕێگەپێدراوە.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('ناونیشانی ناوخۆیی ڕێگەپێدراو نییە.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('ئایپی تایبەت ڕێگەپێدراو نییە.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) {
      throw new Error('دۆمەین نەدۆزرایەوە.');
    }
    for (const record of records) {
      if (isPrivateIp(record.address)) {
        throw new Error('پەیوەندی بە تۆڕی ناوخۆیی ڕێگەپێدراو نییە.');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('تۆڕی ناوخۆیی')) {
      throw err;
    }
    throw new Error('نەتوانرا دۆمەینەکە بپشکنرێت.');
  }

  return parsed;
}

async function fetchPublicSafe(
  initialUrl: string,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  let currentUrl = initialUrl;
  const maxRedirects = 5;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstream = await fetch(validated.toString(), {
        signal: controller.signal,
        headers,
        redirect: 'manual',
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        if (!location) {
          throw new Error('ئاڕاستەکردنەوەی ناونیشان بەتاڵە.');
        }
        currentUrl = new URL(location, validated).toString();
        continue;
      }

      return { response: upstream, finalUrl: validated.toString() };
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error('ژمارەی ئاڕاستەکردنەوەکان زۆرە.');
}

function rewriteM3u8Manifest(manifestText: string, baseUrl: string): string {
  const lines = manifestText.split(/\r?\n/);
  const base = new URL(baseUrl);

  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Rewrite URI="..." attributes inside tags like #EXT-X-KEY or #EXT-X-MEDIA
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_match, rawUri: string) => {
          try {
            const resolved = new URL(rawUri, base).toString();
            return `URI="/api/proxy-stream?url=${encodeURIComponent(resolved)}"`;
          } catch {
            return `URI="${rawUri}"`;
          }
        });
      }

      // Rewrite media / variant playlist lines
      try {
        const resolved = new URL(trimmed, base).toString();
        return `/api/proxy-stream?url=${encodeURIComponent(resolved)}`;
      } catch {
        return line;
      }
    })
    .join('\n');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Proxy for fetching M3U / M3U8 playlists without browser CORS issues
  app.get('/api/fetch-playlist', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'ناونیشانی لیستەکە بەتاڵە.' });
      return;
    }

    try {
      const { response: upstream } = await fetchPublicSafe(
        rawUrl,
        {
          'User-Agent': 'Qaladze_IPTV/1.0',
          Accept: 'application/x-mpegURL, application/vnd.apple.mpegurl, text/plain, */*',
        },
        15000
      );

      if (!upstream.ok) {
        res.status(upstream.status).json({
          error: `سێرڤەر وەڵامی دایەوە بە کۆدی ${upstream.status}`,
        });
        return;
      }

      const contentLength = Number(upstream.headers.get('content-length') || '0');
      if (contentLength > 15 * 1024 * 1024) {
        res.status(413).json({ error: 'قەبارەی فایلەکە زۆر گەورەیە (لە 15MB زیاترە).' });
        return;
      }

      const text = await upstream.text();
      if (text.length > 15 * 1024 * 1024) {
        res.status(413).json({ error: 'قەبارەی فایلەکە زۆر گەورەیە.' });
        return;
      }

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.send(text);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'کاتی چاوەڕوانی تەواو بوو.'
          : err instanceof Error
            ? err.message
            : 'هەڵەیەک لە هێنانی لیستەکە ڕوویدا.';
      res.status(502).json({ error: message });
    }
  });

  // Stream proxy for CORS-blocked HLS manifests and segments
  app.get('/api/proxy-stream', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).send('Missing url');
      return;
    }

    try {
      const { response: upstream, finalUrl } = await fetchPublicSafe(
        rawUrl,
        {
          'User-Agent': 'Mozilla/5.0 (compatible; Qaladze_IPTV/1.0)',
          Accept: '*/*',
        },
        20000
      );

      if (!upstream.ok) {
        res.status(upstream.status).send(`Upstream error: ${upstream.status}`);
        return;
      }

      const contentType = upstream.headers.get('content-type') || '';
      const isManifest =
        contentType.includes('mpegurl') ||
        finalUrl.toLowerCase().includes('.m3u8') ||
        finalUrl.toLowerCase().includes('.m3u');

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store');

      if (isManifest) {
        const manifestText = await upstream.text();
        const rewritten = rewriteM3u8Manifest(manifestText, finalUrl);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.send(rewritten);
        return;
      }

      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      if (upstream.body) {
        const nodeStream = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
        nodeStream.on('error', () => {
          if (!res.headersSent) res.status(502).end();
          else res.end();
        });
        nodeStream.pipe(res);
      } else {
        const buffer = Buffer.from(await upstream.arrayBuffer());
        res.send(buffer);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Proxy error';
      if (!res.headersSent) {
        res.status(502).send(message);
      }
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const legacyOrTvUaRegex =
    /VIDAA|Hisense|Vewd|Opera|Presto|Tizen|Web0S|webOS|SMART-TV|SmartTV|NetCast|HbbTV|Maple|Toshiba|Philips|Sony|BRAVIA|AFT|CrKey|Turbo|Seraphic|NetRange|Android TV|Chrome\/[1-7][0-9]\.|CriOS\/[1-7][0-9]\.|Firefox\/[1-5][0-9]\.|Version\/[0-9]\.|Version\/1[0-3]\.|AppleWebKit\/53[0-7]|MSIE|Trident|Edge\/1[0-8]/i;

  const servePwaStatic = (req: Request, res: Response, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const urlPath = req.path || '';
    if (urlPath === '/sw.js') {
      const filePath = path.join(distDir, 'sw.js');
      if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.setHeader('Service-Worker-Allowed', '/');
        res.sendFile(filePath);
        return;
      }
    }
    if (/^\/workbox-[^/]+\.js$/.test(urlPath)) {
      const fileName = path.basename(urlPath);
      const filePath = path.join(distDir, fileName);
      if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.sendFile(filePath);
        return;
      }
    }
    if (urlPath === '/manifest.json') {
      const filePath = path.join(distDir, 'manifest.json');
      if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(filePath);
        return;
      }
    }
    next();
  };

  if (fs.existsSync(distDir)) {
    app.use(servePwaStatic);
  }

  if (!isProd) {
    if (fs.existsSync(distDir)) {
      app.use('/assets', express.static(path.join(distDir, 'assets')));
      app.use((req: Request, res: Response, next) => {
        if (req.method !== 'GET') return next();
        const urlPath = req.path || '/';
        if (
          urlPath.startsWith('/api/') ||
          urlPath.startsWith('/src/') ||
          urlPath.startsWith('/@') ||
          urlPath.startsWith('/node_modules/')
        ) {
          return next();
        }
        const ua = req.get('user-agent') || '';
        const forceLegacy = req.query.legacy === '1' || req.query.tv === '1';
        const wantsHtml = (req.get('accept') || '').includes('text/html') || urlPath === '/';
        if ((forceLegacy || legacyOrTvUaRegex.test(ua)) && wantsHtml && fs.existsSync(distIndex)) {
          res.setHeader('Cache-Control', 'no-cache');
          res.sendFile(distIndex);
          return;
        }
        next();
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(distIndex)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(distIndex);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
