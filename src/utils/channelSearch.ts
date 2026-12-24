import type { AppLanguage, Channel } from '../types/iptv';
import { translateCategory, translateChannelLang } from '../i18n/translations';

export type SearchFieldFilter = 'all' | 'name' | 'number' | 'category' | 'origin';

export interface ChannelMatchResult {
  score: number;
  matchedFields: ('name' | 'number' | 'category' | 'origin' | 'quality')[];
}

const CHAR_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ٱ': 'ا',
  'ي': 'ی',
  'ى': 'ی',
  'ئ': 'ی',
  'ك': 'ک',
  'ة': 'ه',
  'ە': 'ه',
  'ھ': 'ه',
  'ۆ': 'و',
  'ؤ': 'و',
  'ڕ': 'ر',
  'ڵ': 'ل',
  'ڤ': 'ف',
  'گ': 'گ',
  'چ': 'چ',
  'ژ': 'ژ',
  'پ': 'پ',
};

const DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640\u200C\u200F]/g;

export function normalizeSearchChar(ch: string): string {
  return CHAR_MAP[ch] ?? ch.toLowerCase();
}

export function normalizeSearchText(input: string): string {
  if (!input) return '';
  const stripped = input.replace(DIACRITICS_RE, '');
  let out = '';
  for (let i = 0; i < stripped.length; i++) {
    out += normalizeSearchChar(stripped[i]);
  }
  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Normalizes `text` while keeping a map back to original string indices
 * so matched tokens can be highlighted accurately even across Kurdish/Arabic variants.
 */
function normalizeWithIndexMap(text: string): { norm: string; origIdx: number[] } {
  let norm = '';
  const origIdx: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (DIACRITICS_RE.test(ch)) {
      DIACRITICS_RE.lastIndex = 0;
      continue;
    }
    DIACRITICS_RE.lastIndex = 0;
    const mapped = normalizeSearchChar(ch);
    for (let j = 0; j < mapped.length; j++) {
      norm += mapped[j];
      origIdx.push(i);
    }
  }
  return { norm, origIdx };
}

export function findHighlightRanges(text: string, query: string): Array<[number, number]> {
  const normQuery = normalizeSearchText(query);
  if (!normQuery || !text) return [];
  const tokens = normQuery.split(' ').filter((t) => t.length >= 1);
  if (tokens.length === 0) return [];

  const { norm, origIdx } = normalizeWithIndexMap(text);
  const rawRanges: Array<[number, number]> = [];

  for (const token of tokens) {
    let startAt = 0;
    while (startAt < norm.length) {
      const idx = norm.indexOf(token, startAt);
      if (idx === -1) break;
      const origStart = origIdx[idx];
      const origEnd = (origIdx[idx + token.length - 1] ?? origStart) + 1;
      rawRanges.push([origStart, origEnd]);
      startAt = idx + token.length;
    }
  }

  if (rawRanges.length === 0) return [];
  rawRanges.sort((a, b) => a[0] - b[0]);

  const merged: Array<[number, number]> = [rawRanges[0]];
  for (let i = 1; i < rawRanges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = rawRanges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }
  return merged;
}

function damerauEditWithinOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return true;
  if (a.length === b.length) {
    let diffs = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        diffs++;
        if (diffs > 1) {
          // Check adjacent transposition
          if (
            diffs === 2 &&
            i > 0 &&
            a[i] === b[i - 1] &&
            a[i - 1] === b[i] &&
            a.slice(i + 1) === b.slice(i + 1)
          ) {
            return true;
          }
          return false;
        }
      }
    }
    return diffs <= 1;
  }
  const shorter = a.length < b.length ? a : b;
  const longer = a.length < b.length ? b : a;
  let si = 0;
  let li = 0;
  let skipped = false;
  while (si < shorter.length && li < longer.length) {
    if (shorter[si] === longer[li]) {
      si++;
      li++;
    } else if (!skipped) {
      skipped = true;
      li++;
    } else {
      return false;
    }
  }
  return true;
}

function matchFuzzyWord(token: string, targetNorm: string): boolean {
  if (token.length < 3 || !targetNorm) return false;
  const words = targetNorm.split(/[\s·\-_/|().]+/).filter(Boolean);
  for (const w of words) {
    if (w.startsWith(token)) return true;
    if (token.length >= 4 && w.length >= 3 && damerauEditWithinOne(token, w)) {
      return true;
    }
  }
  return false;
}

interface CachedChannelSearchMeta {
  nameNorm: string;
  numStr: string;
  numPadded: string;
  categoryVariants: string[];
  originVariants: string[];
  qualityText: string;
}

const channelMetaCache = new WeakMap<Channel, CachedChannelSearchMeta>();
const categoryVariantsCache = new Map<string, string[]>();
const originVariantsCache = new Map<string, string[]>();

function getCategoryVariants(group: string): string[] {
  const key = group || '';
  const cached = categoryVariantsCache.get(key);
  if (cached) return cached;
  const variants = Array.from(
    new Set(
      [
        key,
        translateCategory(key, 'ckb'),
        translateCategory(key, 'ar'),
        translateCategory(key, 'en'),
      ]
        .map(normalizeSearchText)
        .filter(Boolean)
    )
  );
  categoryVariantsCache.set(key, variants);
  return variants;
}

function getOriginVariants(country?: string, language?: string): string[] {
  const cacheKey = `${country ?? ''}\0${language ?? ''}`;
  const cached = originVariantsCache.get(cacheKey);
  if (cached) return cached;
  const variants = Array.from(
    new Set(
      [
        country ?? '',
        language ?? '',
        language ? translateChannelLang(language, 'ckb') : '',
        language ? translateChannelLang(language, 'ar') : '',
        language ? translateChannelLang(language, 'en') : '',
      ]
        .map(normalizeSearchText)
        .filter(Boolean)
    )
  );
  originVariantsCache.set(cacheKey, variants);
  return variants;
}

function getChannelSearchMeta(channel: Channel): CachedChannelSearchMeta {
  const cached = channelMetaCache.get(channel);
  if (cached) return cached;

  const numStr = String(channel.number);
  const meta: CachedChannelSearchMeta = {
    nameNorm: normalizeSearchText(channel.name),
    numStr,
    numPadded: numStr.padStart(3, '0'),
    categoryVariants: getCategoryVariants(channel.group),
    originVariants: getOriginVariants(channel.country, channel.language),
    qualityText: channel.isFullQualityHint ? 'fhd full hd 1080p' : 'hd live',
  };
  channelMetaCache.set(channel, meta);
  return meta;
}

export function scoreChannelMatch(
  channel: Channel,
  query: string,
  options: {
    field?: SearchFieldFilter;
    uiLanguage?: AppLanguage;
  } = {}
): ChannelMatchResult | null {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) {
    return { score: 1, matchedFields: [] };
  }

  const field = options.field ?? 'all';
  const tokens = normQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) {
    return { score: 1, matchedFields: [] };
  }

  const { nameNorm, numStr, numPadded, categoryVariants, originVariants, qualityText } =
    getChannelSearchMeta(channel);

  let totalScore = 0;
  const matchedSet = new Set<'name' | 'number' | 'category' | 'origin' | 'quality'>();

  for (const token of tokens) {
    const cleanToken = token.startsWith('#') ? token.slice(1) : token;
    if (!cleanToken) continue;

    let tokenBest = 0;

    // 1. Number match
    if (field === 'all' || field === 'number') {
      if (cleanToken === numStr || cleanToken === numPadded) {
        tokenBest = Math.max(tokenBest, 120);
        matchedSet.add('number');
      } else if (numPadded.includes(cleanToken) || numStr.includes(cleanToken)) {
        tokenBest = Math.max(tokenBest, 70);
        matchedSet.add('number');
      }
    }

    // 2. Name match
    if (field === 'all' || field === 'name') {
      if (nameNorm === cleanToken) {
        tokenBest = Math.max(tokenBest, 110);
        matchedSet.add('name');
      } else if (nameNorm.startsWith(cleanToken)) {
        tokenBest = Math.max(tokenBest, 95);
        matchedSet.add('name');
      } else if (nameNorm.includes(cleanToken)) {
        tokenBest = Math.max(tokenBest, 75);
        matchedSet.add('name');
      } else if (matchFuzzyWord(cleanToken, nameNorm)) {
        tokenBest = Math.max(tokenBest, 45);
        matchedSet.add('name');
      }
    }

    // 3. Category match (across Kurdish, Arabic, English)
    if (field === 'all' || field === 'category') {
      for (const cat of categoryVariants) {
        if (cat === cleanToken) {
          tokenBest = Math.max(tokenBest, 65);
          matchedSet.add('category');
        } else if (cat.includes(cleanToken) || matchFuzzyWord(cleanToken, cat)) {
          tokenBest = Math.max(tokenBest, 50);
          matchedSet.add('category');
        }
      }
    }

    // 4. Country / Language match
    if (field === 'all' || field === 'origin') {
      for (const orig of originVariants) {
        if (orig === cleanToken) {
          tokenBest = Math.max(tokenBest, 60);
          matchedSet.add('origin');
        } else if (orig.includes(cleanToken) || matchFuzzyWord(cleanToken, orig)) {
          tokenBest = Math.max(tokenBest, 45);
          matchedSet.add('origin');
        }
      }
    }

    // 5. Quality hint match (when searching all fields)
    if (field === 'all' && qualityText.includes(cleanToken)) {
      tokenBest = Math.max(tokenBest, 35);
      matchedSet.add('quality');
    }

    // Every token must match at least one allowed field
    if (tokenBest === 0) {
      return null;
    }

    totalScore += tokenBest;
  }

  // Exact full-phrase bonus in name
  if ((field === 'all' || field === 'name') && tokens.length > 1 && nameNorm.includes(normQuery)) {
    totalScore += 40;
  }

  return {
    score: totalScore,
    matchedFields: Array.from(matchedSet),
  };
}

export function scoreTextMatch(
  parts: Array<string | undefined>,
  query: string
): number | null {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return 1;
  const tokens = normQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;

  const normParts = parts.map((p) => normalizeSearchText(p ?? '')).filter(Boolean);
  let totalScore = 0;

  for (const token of tokens) {
    let best = 0;
    for (let i = 0; i < normParts.length; i++) {
      const part = normParts[i];
      const weightBoost = i === 0 ? 25 : 0; // title/primary field boost
      if (part === token) {
        best = Math.max(best, 90 + weightBoost);
      } else if (part.startsWith(token)) {
        best = Math.max(best, 75 + weightBoost);
      } else if (part.includes(token)) {
        best = Math.max(best, 55 + weightBoost);
      } else if (matchFuzzyWord(token, part)) {
        best = Math.max(best, 30 + weightBoost);
      }
    }
    if (best === 0) return null;
    totalScore += best;
  }

  return totalScore;
}
