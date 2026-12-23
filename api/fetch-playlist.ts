import dns from 'node:dns/promises';
import net from 'node:net';

interface ServerlessReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  setHeader: (name: string, value: string) => void;
  send: (body: string) => void;
  json: (body: Record<string, unknown>) => void;
  end: () => void;
}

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

  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error('دۆمەین نەدۆزرایەوە.');
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error('پەیوەندی بە تۆڕی ناوخۆیی ڕێگەپێدراو نییە.');
    }
  }

  return parsed;
}

async function fetchPublicSafe(initialUrl: string, timeoutMs: number): Promise<Response> {
  let currentUrl = initialUrl;
  const maxRedirects = 5;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstream = await fetch(validated.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Qaladze_IPTV/1.0',
          Accept: 'application/x-mpegURL, application/vnd.apple.mpegurl, text/plain, */*',
        },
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

      return upstream;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('ژمارەی ئاڕاستەکردنەوەکان زۆرە.');
}

function extractUrlParam(req: ServerlessReq): string {
  const fromQuery = req.query?.url;
  if (typeof fromQuery === 'string') return fromQuery.trim();
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === 'string') return fromQuery[0].trim();
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      return (parsed.searchParams.get('url') || '').trim();
    } catch {
      return '';
    }
  }
  return '';
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawUrl = extractUrlParam(req);
  if (!rawUrl) {
    res.status(400).json({ error: 'ناونیشانی لیستەکە بەتاڵە.' });
    return;
  }

  try {
    const upstream = await fetchPublicSafe(rawUrl, 15000);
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
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(text);
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'کاتی چاوەڕوانی تەواو بوو.'
        : err instanceof Error
          ? err.message
          : 'نەتوانرا لیستەکە لەو ناونیشانەوە بهێنرێت.';
    res.status(502).json({ error: message });
  }
}
