import type { Channel, MovieItem, PosterMotif } from '../types/iptv';

const CATEGORY_MAP: Record<string, string> = {
  news: 'هەواڵ',
  sport: 'وەرزش',
  sports: 'وەرزش',
  movie: 'فیلم و سینەما',
  movies: 'فیلم و سینەما',
  cinema: 'فیلم و سینەما',
  film: 'فیلم و سینەما',
  series: 'زنجیرە',
  drama: 'فیلم و سینەما',
  documentary: 'بەڵگەنامەیی',
  science: 'بەڵگەنامەیی',
  kids: 'منداڵان',
  animation: 'منداڵان',
  music: 'موزیک',
  entertainment: 'فیلم و سینەما',
  family: 'فیلم و سینەما',
  culture: 'کوردی',
  education: 'بەڵگەنامەیی',
  lifestyle: 'گشتی',
  general: 'گشتی',
  undefined: 'گشتی',
  kurdish: 'کوردی',
  kurdistan: 'کوردی',
  kur: 'کوردی',
  arabic: 'عەرەبی',
  religious: 'گشتی',
};

const MOVIE_KEYWORDS = ['vod', 'movie', 'film', 'فیلم', 'سینەما', 'cinema'];
const POSTER_MOTIFS: PosterMotif[] = [
  'rift',
  'blade',
  'cyber',
  'ocean',
  'cosmos',
  'ember',
  'gold',
  'prism',
];
const POSTER_GRADIENTS = [
  'from-[#1e1b4b] via-[#4338ca] to-[#0f172a]',
  'from-[#450a0a] via-[#991b1b] to-[#111827]',
  'from-[#042f2e] via-[#0e7490] to-[#082f49]',
  'from-[#2e1065] via-[#701a75] to-[#0f172a]',
  'from-[#422006] via-[#b45309] to-[#1c1917]',
];

export function normalizeCategory(rawGroup?: string): string {
  if (!rawGroup || !rawGroup.trim()) return 'گشتی';
  const primary = rawGroup.split(';')[0].trim();
  const lower = primary.toLowerCase();
  if (CATEGORY_MAP[lower]) return CATEGORY_MAP[lower];
  for (const [key, label] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(key)) return label;
  }
  return primary;
}

function extractAttr(line: string, attrName: string): string | undefined {
  const regex = new RegExp(`${attrName}="([^"]*)"`, 'i');
  const match = line.match(regex);
  return match?.[1]?.trim() || undefined;
}

export interface ParsedPlaylistBundle {
  channels: Channel[];
  movies: MovieItem[];
}

export function parseM3uPlaylistFull(
  content: string,
  playlistId: string,
  startingNumber = 1
): ParsedPlaylistBundle {
  const lines = content.split(/\r?\n/);
  const channels: Channel[] = [];
  const movies: MovieItem[] = [];
  const seenUrls = new Set<string>();

  let currentName = '';
  let currentGroupRaw = '';
  let currentGroup = '';
  let currentLogo: string | undefined;
  let currentLang: string | undefined;
  let currentCountry: string | undefined;
  let currentTvgId: string | undefined;
  let nextNumber = startingNumber;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const commaIndex = line.lastIndexOf(',');
      const metaPart = commaIndex !== -1 ? line.slice(0, commaIndex) : line;
      const titlePart = commaIndex !== -1 ? line.slice(commaIndex + 1).trim() : '';

      const tvgName = extractAttr(metaPart, 'tvg-name');
      currentName = titlePart || tvgName || `کەناڵی ${nextNumber}`;
      currentLogo = extractAttr(metaPart, 'tvg-logo');
      currentGroupRaw = extractAttr(metaPart, 'group-title') || '';
      currentGroup = normalizeCategory(currentGroupRaw);
      currentLang = extractAttr(metaPart, 'tvg-language');
      currentCountry = extractAttr(metaPart, 'tvg-country');
      currentTvgId = extractAttr(metaPart, 'tvg-id');
    } else if (line.startsWith('#EXTGRP:')) {
      const grp = line.slice('#EXTGRP:'.length).trim();
      if (grp) {
        currentGroupRaw = grp;
        currentGroup = normalizeCategory(grp);
      }
    } else if (line.startsWith('#')) {
      continue;
    } else if (/^https?:\/\//i.test(line)) {
      if (seenUrls.has(line)) {
        currentName = '';
        currentGroup = '';
        currentGroupRaw = '';
        currentLogo = undefined;
        continue;
      }
      seenUrls.add(line);

      const channelName = currentName || `کەناڵی ${nextNumber}`;
      const lowerUrl = line.toLowerCase();
      const lowerGrp = currentGroupRaw.toLowerCase();
      const isVodFile = Boolean(lowerUrl.match(/\.(mp4|mkv|avi|mov)(\?|$)/));
      const isMovieGroup =
        isVodFile || MOVIE_KEYWORDS.some((kw) => lowerGrp.includes(kw));
      const isFullHint = /4k|uhd|1080p|fhd/i.test(channelName);

      if (isVodFile || (isMovieGroup && lowerUrl.includes('/movie/'))) {
        const idx = movies.length;
        movies.push({
          id: `${playlistId}-mov-${idx}-${hashString(line)}`,
          title: channelName,
          year: '2025',
          duration: 'فیلم',
          rating: '8.0',
          genre: currentGroup === 'گشتی' ? 'فیلم و سینەما' : currentGroup,
          language: currentLang || 'جیهانی',
          country: currentCountry || 'نێودەوڵەتی',
          quality: isFullHint ? 'FHD' : 'HD',
          synopsis: `لە لیستی M3U زیادکراوە (${channelName}).`,
          director: 'لیستی تایبەت',
          cast: [],
          streamUrl: line,
          posterGradient: POSTER_GRADIENTS[idx % POSTER_GRADIENTS.length],
          posterAccent: '#60a5fa',
          posterMotif: POSTER_MOTIFS[idx % POSTER_MOTIFS.length],
          posterImage: currentLogo,
          playlistId,
          isCustom: true,
          recentlyAdded: true,
        });
      } else {
        channels.push({
          id: `${playlistId}-${nextNumber}-${hashString(line)}`,
          number: nextNumber,
          name: channelName,
          url: line,
          group: currentGroup || 'گشتی',
          logo: currentLogo,
          language: currentLang,
          country: currentCountry,
          tvgId: currentTvgId,
          playlistId,
          isFullQualityHint: isFullHint,
        });
        nextNumber += 1;
      }

      currentName = '';
      currentGroup = '';
      currentGroupRaw = '';
      currentLogo = undefined;
      currentLang = undefined;
      currentCountry = undefined;
      currentTvgId = undefined;
    }
  }

  return { channels, movies };
}

export function parseM3uPlaylist(
  content: string,
  playlistId: string,
  startingNumber = 1
): Channel[] {
  return parseM3uPlaylistFull(content, playlistId, startingNumber).channels;
}

export function exportChannelsToM3u(channels: Channel[]): string {
  const lines = ['#EXTM3U'];
  for (const ch of channels) {
    const attrs = [
      ch.tvgId ? `tvg-id="${ch.tvgId}"` : '',
      `tvg-name="${ch.name.replace(/"/g, '')}"`,
      ch.logo ? `tvg-logo="${ch.logo}"` : '',
      `group-title="${ch.group.replace(/"/g, '')}"`,
    ]
      .filter(Boolean)
      .join(' ');
    lines.push(`#EXTINF:-1 ${attrs},${ch.name}`);
    lines.push(ch.url);
  }
  return lines.join('\n');
}

function hashString(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}
