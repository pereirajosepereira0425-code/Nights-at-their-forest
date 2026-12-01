import dns from 'node:dns/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type { BuiltStructure, MedicalToolId, BodyPartId, RemotePlayerState } from './src/game/types';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// --- Safe SSRF Guards for In-Game Chrome Terminal ---
function isPrivateOrBlockedIp(ip: string): boolean {
  const cleaned = ip.replace(/^::ffff:/i, '');
  if (net.isIPv4(cleaned)) {
    const parts = cleaned.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(cleaned)) {
    const lower = cleaned.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true;
    }
    return false;
  }
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are permitted.');
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked local hostname.');
  }
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) throw new Error('Blocked private IP.');
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length) throw new Error('Could not resolve host.');
  for (const entry of resolved) {
    if (isPrivateOrBlockedIp(entry.address)) {
      throw new Error('Blocked private network resolution.');
    }
  }
  return parsed;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtmlToReadable(html: string, baseUrl: string): {
  title: string;
  excerpt: string;
  paragraphs: string[];
  links: Array<{ text: string; url: string }>;
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')) : baseUrl;

  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ');

  const links: Array<{ text: string; url: string }> = [];
  const seenUrls = new Set<string>();
  const linkRe = /<a[^>]+href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(cleaned)) !== null && links.length < 18) {
    try {
      const abs = new URL(m[1], baseUrl);
      if (abs.protocol !== 'http:' && abs.protocol !== 'https:') continue;
      const text = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ''));
      if (text.length < 3 || seenUrls.has(abs.href)) continue;
      seenUrls.add(abs.href);
      links.push({ text: text.slice(0, 72), url: abs.href });
    } catch {
      // Skip malformed URLs
    }
  }

  const blockChunks = cleaned
    .split(/<\/(?:p|h1|h2|h3|h4|li|blockquote|div|section)>/i)
    .map((chunk) => decodeHtmlEntities(chunk.replace(/<[^>]+>/g, ' ')))
    .filter((line) => line.length >= 24 && !line.startsWith('{'));

  const paragraphs = blockChunks.slice(0, 26);
  const excerpt = paragraphs.slice(0, 3).join(' ').slice(0, 420);
  return { title, excerpt, paragraphs, links };
}

interface ChromeSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

interface ReadableWebPage {
  url: string;
  status: number;
  title: string;
  excerpt: string;
  paragraphs: string[];
  links: Array<{ text: string; url: string }>;
  embedUrl?: string;
}

const KNOWN_SITES: Array<{
  keywords: string[];
  title: string;
  url: string;
  snippet: string;
  source: string;
}> = [
  {
    keywords: ['youtube', 'yt', 'you tube'],
    title: 'YouTube — Official Website',
    url: 'https://www.youtube.com/',
    snippet: 'Watch videos, music, gaming streams, and search YouTube directly inside the Chrome Field Terminal.',
    source: 'Official Site · youtube.com',
  },
  {
    keywords: ['google', 'google.com', 'google search'],
    title: 'Google — Official Search Homepage',
    url: 'https://www.google.com/',
    snippet: 'Official Google portal with quick links to Search, YouTube, Maps, News, Gmail, and Wikipedia.',
    source: 'Official Site · google.com',
  },
  {
    keywords: ['dead timber', 'deadtimber', 'ai.studio', 'ai studio', 'play dead timber', 'game'],
    title: '🌲 DEAD TIMBER — Play Dead Timber Inside Dead Timber',
    url: 'https://ai.studio/apps/45b38a1e-2da3-43b3-b944-f64206ea706b?fullscreenApplet=true',
    snippet: 'Launch and play the full DEAD TIMBER 3D Survival Horror game right inside your in-game PC!',
    source: 'Official Game · ai.studio',
  },
  {
    keywords: ['roblox', 'poolbidd', 'roblox.com'],
    title: 'Roblox — Official Website',
    url: 'https://www.roblox.com/',
    snippet: 'Create, explore, and play millions of 3D experiences on Roblox.',
    source: 'Official Site · roblox.com',
  },
  {
    keywords: ['wikipedia', 'wiki'],
    title: 'Wikipedia — The Free Encyclopedia',
    url: 'https://en.wikipedia.org/wiki/Main_Page',
    snippet: 'Browse millions of encyclopedia articles in readable mode inside the Chrome Field Terminal.',
    source: 'Official Site · wikipedia.org',
  },
  {
    keywords: ['github'],
    title: 'GitHub — Where the world builds software',
    url: 'https://github.com/',
    snippet: 'Explore open-source code repositories, packages, and developer tools.',
    source: 'Official Site · github.com',
  },
  {
    keywords: ['reddit'],
    title: 'Reddit — Dive into anything',
    url: 'https://www.reddit.com/',
    snippet: 'Communities, discussions, gaming threads, and news.',
    source: 'Official Site · reddit.com',
  },
  {
    keywords: ['twitch'],
    title: 'Twitch — Live Streaming',
    url: 'https://www.twitch.tv/',
    snippet: 'Watch live gaming streams, esports, and creators.',
    source: 'Official Site · twitch.tv',
  },
  {
    keywords: ['discord'],
    title: 'Discord — Group Chat & Voice',
    url: 'https://discord.com/',
    snippet: 'Talk, play, and hang out with friends and gaming communities.',
    source: 'Official Site · discord.com',
  },
  {
    keywords: ['spotify'],
    title: 'Spotify — Web Player & Music',
    url: 'https://open.spotify.com/',
    snippet: 'Listen to music, playlists, and podcasts online.',
    source: 'Official Site · spotify.com',
  },
  {
    keywords: ['google maps', 'maps'],
    title: 'Google Maps',
    url: 'https://maps.google.com/',
    snippet: 'Explore maps, directions, and places worldwide.',
    source: 'Official Site · maps.google.com',
  },
  {
    keywords: ['gmail'],
    title: 'Gmail — Email by Google',
    url: 'https://mail.google.com/',
    snippet: 'Fast, secure email by Google.',
    source: 'Official Site · mail.google.com',
  },
];

function extractYtInitialJson(html: string, varName: 'ytInitialData' | 'ytInitialPlayerResponse'): Record<string, unknown> | null {
  const markers = [`var ${varName} = `, `window["${varName}"] = `, `${varName} = `];
  for (const marker of markers) {
    const startIdx = html.indexOf(marker);
    if (startIdx < 0) continue;
    const jsonStart = html.indexOf('{', startIdx + marker.length);
    if (jsonStart < 0) continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    const limit = Math.min(html.length, jsonStart + 900_000);
    for (let i = jsonStart; i < limit; i++) {
      const ch = html[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            try {
              return JSON.parse(html.slice(jsonStart, i + 1)) as Record<string, unknown>;
            } catch {
              return null;
            }
          }
        }
      }
    }
  }
  return null;
}

function collectYouTubeVideosFromJson(root: unknown, maxItems = 12): Array<{
  videoId: string;
  title: string;
  channel: string;
  meta: string;
}> {
  const found: Array<{ videoId: string; title: string; channel: string; meta: string }> = [];
  const seen = new Set<string>();
  const stack: unknown[] = [root];
  let visited = 0;

  while (stack.length > 0 && found.length < maxItems && visited < 8000) {
    const cur = stack.pop();
    visited++;
    if (!cur || typeof cur !== 'object') continue;

    if (Array.isArray(cur)) {
      for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]);
      continue;
    }

    const rec = cur as Record<string, unknown>;
    const vr = (rec.videoRenderer ?? rec.compactVideoRenderer) as Record<string, unknown> | undefined;
    if (vr && typeof vr.videoId === 'string' && !seen.has(vr.videoId)) {
      seen.add(vr.videoId);
      const titleObj = vr.title as { runs?: Array<{ text?: string }>; simpleText?: string } | undefined;
      const title =
        titleObj?.simpleText ||
        titleObj?.runs?.map((r) => r.text || '').join('') ||
        `YouTube Video (${vr.videoId})`;
      const ownerObj = (vr.ownerText ?? vr.longBylineText ?? vr.shortBylineText) as
        | { runs?: Array<{ text?: string }> }
        | undefined;
      const channel = ownerObj?.runs?.map((r) => r.text || '').join('') || 'YouTube Creator';
      const viewsObj = vr.shortViewCountText as { simpleText?: string; runs?: Array<{ text?: string }> } | undefined;
      const lenObj = vr.lengthText as { simpleText?: string } | undefined;
      const views = viewsObj?.simpleText || viewsObj?.runs?.map((r) => r.text || '').join('') || '';
      const dur = lenObj?.simpleText || '';
      const meta = [channel, dur, views].filter(Boolean).join(' · ');
      found.push({ videoId: vr.videoId, title, channel, meta });
    }

    for (const val of Object.values(rec)) {
      if (val && typeof val === 'object') stack.push(val);
    }
  }
  return found;
}

async function fetchYouTubeVideos(searchQuery: string): Promise<Array<{
  videoId: string;
  title: string;
  channel: string;
  meta: string;
}>> {
  try {
    const url = searchQuery
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`
      : 'https://www.youtube.com/';
    const resp = await fetch(url, {
      signal: AbortSignal.timeout(5500),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!resp.ok) return [];
    const html = (await resp.text()).slice(0, 1_600_000);
    const data = extractYtInitialJson(html, 'ytInitialData');
    if (!data) return [];
    return collectYouTubeVideosFromJson(data, 10);
  } catch {
    return [];
  }
}

async function runLiveSearch(q: string): Promise<ChromeSearchResult[]> {
  const results: ChromeSearchResult[] = [];
  const seenUrls = new Set<string>();
  const pushUnique = (item: ChromeSearchResult) => {
    const key = item.url.replace(/\/+$/, '').toLowerCase();
    if (seenUrls.has(key)) return;
    seenUrls.add(key);
    results.push(item);
  };

  const lowerQ = q.toLowerCase().trim();

  // 1. Direct official website matches for common platforms & queries
  for (const site of KNOWN_SITES) {
    if (site.keywords.some((kw) => lowerQ === kw || lowerQ.includes(kw))) {
      pushUnique({
        title: site.title,
        url: site.url,
        snippet: site.snippet,
        source: site.source,
      });
    }
  }

  // 2. Query DuckDuckGo Instant Answer JSON + Wikipedia API (+ YouTube videos if relevant)
  const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`;
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=6&utf8=1`;
  const wantsVideo = /\b(youtube|yt|video|song|music|gameplay|roblox|trailer|watch)\b/i.test(lowerQ);

  const [ddgResp, wikiResp, ytVideos] = await Promise.all([
    fetch(ddgUrl, { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'DeadTimberChromeTerminal/1.0' } }).catch(() => null),
    fetch(wikiUrl, { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'DeadTimberChromeTerminal/1.0' } }).catch(() => null),
    wantsVideo ? fetchYouTubeVideos(lowerQ === 'youtube' ? 'trending' : q) : Promise.resolve([]),
  ]);

  if (ddgResp && ddgResp.ok) {
    try {
      const ddgText = await ddgResp.text();
      if (ddgText.trim().startsWith('{')) {
        const ddg = JSON.parse(ddgText) as {
          Heading?: string;
          AbstractText?: string;
          AbstractURL?: string;
          OfficialWebsite?: string;
          Results?: Array<{ Text?: string; FirstURL?: string }>;
          RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
        };

        // Put OfficialWebsite & ddg.Results (Official site links!) ahead of encyclopedic articles
        if (ddg.OfficialWebsite) {
          pushUnique({
            title: `${ddg.Heading || q} — Official Website`,
            url: ddg.OfficialWebsite,
            snippet: ddg.AbstractText || `Visit the official website for ${q}.`,
            source: 'Official Website',
          });
        }
        if (Array.isArray(ddg.Results)) {
          for (const resItem of ddg.Results) {
            if (resItem.FirstURL) {
              pushUnique({
                title: resItem.Text || `${ddg.Heading || q} — Official Site`,
                url: resItem.FirstURL,
                snippet: ddg.AbstractText || resItem.Text || `Official link for ${q}.`,
                source: 'Official Website',
              });
            }
          }
        }
        if (ddg.AbstractText && ddg.AbstractURL) {
          pushUnique({
            title: ddg.Heading || q,
            url: ddg.AbstractURL,
            snippet: ddg.AbstractText,
            source: 'Google / DDG Answer',
          });
        }
        if (Array.isArray(ddg.RelatedTopics)) {
          for (const topic of ddg.RelatedTopics.slice(0, 4)) {
            if (topic.Text && topic.FirstURL) {
              pushUnique({
                title: topic.Text.split(' - ')[0] || topic.Text.slice(0, 60),
                url: topic.FirstURL,
                snippet: topic.Text,
                source: 'Web Result',
              });
            }
          }
        }
      }
    } catch {
      // Ignore non-JSON DuckDuckGo instant answer payload
    }
  }

  for (const vid of ytVideos.slice(0, 5)) {
    pushUnique({
      title: `📺 ${vid.title}`,
      url: `https://www.youtube.com/watch?v=${vid.videoId}`,
      snippet: vid.meta || `Watch on YouTube (${vid.channel})`,
      source: 'YouTube Video',
    });
  }

  if (wikiResp && wikiResp.ok) {
    try {
      const wikiText = await wikiResp.text();
      if (wikiText.trim().startsWith('{')) {
        const wiki = JSON.parse(wikiText) as {
          query?: { search?: Array<{ title: string; snippet: string; pageid: number }> };
        };
        const list = wiki.query?.search ?? [];
        for (const item of list) {
          pushUnique({
            title: item.title,
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
            snippet: decodeHtmlEntities(item.snippet.replace(/<[^>]+>/g, '')),
            source: 'Wikipedia',
          });
        }
      }
    } catch {
      // Ignore malformed Wikipedia JSON payload
    }
  }

  // Direct Google & YouTube Search fallback links that work inside Chrome Terminal Reader!
  pushUnique({
    title: `Google Web Results for "${q}"`,
    url: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    snippet: `Browse live web links & Google Search results for "${q}" inside Chrome Terminal.`,
    source: 'Google Search',
  });
  if (!wantsVideo) {
    pushUnique({
      title: `Search "${q}" on YouTube`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
      snippet: `Find playable YouTube videos matching "${q}".`,
      source: 'YouTube Search',
    });
  }

  return results;
}

async function resolveGoogleSpecialUrl(safeUrl: URL): Promise<ReadableWebPage | null> {
  const host = safeUrl.hostname.toLowerCase();
  const isGoogle = host === 'google.com' || host.endsWith('.google.com');
  if (!isGoogle) return null;

  // Unwrap Google /url?q=... redirect targets
  if (safeUrl.pathname === '/url') {
    const target = safeUrl.searchParams.get('q') || safeUrl.searchParams.get('url');
    if (target && /^https?:\/\//i.test(target)) {
      return null; // Let main handler follow safe URL if desired or handle below
    }
  }

  // Google Homepage (www.google.com/)
  const qParam = safeUrl.searchParams.get('q')?.trim();
  if ((safeUrl.pathname === '/' || safeUrl.pathname === '/webhp') && !qParam) {
    return {
      url: 'https://www.google.com/',
      status: 200,
      title: 'Google — Field Search Portal',
      excerpt: 'Google homepage inside Pinewood Chrome Terminal. Use the address bar above to search anything or pick a Google / Web destination below.',
      paragraphs: [
        'Welcome to Google inside the DEAD TIMBER Chrome Field Terminal. Type any search or website URL into the Chrome bar above, or open one of the popular web portals below.',
      ],
      links: [
        { text: '📺 YouTube (Official)', url: 'https://www.youtube.com/' },
        { text: '🌲 DEAD TIMBER (Play Game Inside PC)', url: 'https://ai.studio/apps/45b38a1e-2da3-43b3-b944-f64206ea706b?fullscreenApplet=true' },
        { text: '🧱 Roblox (Official)', url: 'https://www.roblox.com/' },
        { text: '📖 Wikipedia Main Page', url: 'https://en.wikipedia.org/wiki/Main_Page' },
        { text: '🌲 Pinewood Survival Search', url: 'https://www.google.com/search?q=wilderness+survival' },
        { text: '💻 GitHub', url: 'https://github.com/' },
        { text: '📰 Google News (Wiki)', url: 'https://en.wikipedia.org/wiki/Portal:Current_events' },
      ],
    };
  }

  // Handle Google /search?q=... AND Google's JS/troubleshooting redirect (/httpservice/retry/enablejs, /sorry, etc.)
  if (
    safeUrl.pathname.startsWith('/search') ||
    safeUrl.pathname.startsWith('/httpservice') ||
    safeUrl.pathname.startsWith('/sorry') ||
    qParam
  ) {
    let query = qParam || '';
    if (!query && safeUrl.searchParams.get('continue')) {
      try {
        const cont = new URL(safeUrl.searchParams.get('continue')!);
        query = cont.searchParams.get('q') || '';
      } catch {
        // Ignore malformed continue param
      }
    }
    if (!query) query = 'Google';

    const live = await runLiveSearch(query);
    return {
      url: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      status: 200,
      title: `Google Search: "${query}"`,
      excerpt: `Live Google-compatible web results for "${query}". Click any link below to open it inside Chrome Terminal.`,
      paragraphs: live
        .filter((r) => !r.url.startsWith('https://www.google.com/search'))
        .slice(0, 8)
        .map((r) => `${r.title} (${r.source}): ${r.snippet}`),
      links: live
        .filter((r) => !r.url.startsWith('https://www.google.com/search'))
        .map((r) => ({ text: `${r.title} — ${r.source}`, url: r.url })),
    };
  }

  return null;
}

async function resolveYouTubeSpecialUrl(safeUrl: URL): Promise<ReadableWebPage | null> {
  const host = safeUrl.hostname.toLowerCase();
  const isYt = host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be';
  if (!isYt) return null;

  // Watch URL -> Embeddable YouTube Player + Details + Related Links
  let videoId = '';
  if (host === 'youtu.be') {
    videoId = safeUrl.pathname.replace(/^\/+/, '').split('/')[0] || '';
  } else if (safeUrl.pathname.startsWith('/watch')) {
    videoId = safeUrl.searchParams.get('v') || '';
  } else if (safeUrl.pathname.startsWith('/shorts/') || safeUrl.pathname.startsWith('/embed/')) {
    videoId = safeUrl.pathname.split('/')[2] || '';
  }

  if (videoId) {
    try {
      const resp = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
        signal: AbortSignal.timeout(6500),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      const html = (await resp.text()).slice(0, 1_500_000);
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/ - YouTube$/i, '')) : `YouTube Video (${videoId})`;
      const playerJson = extractYtInitialJson(html, 'ytInitialPlayerResponse');
      const vd = playerJson?.videoDetails as { shortDescription?: string; author?: string; viewCount?: string } | undefined;
      const initialData = extractYtInitialJson(html, 'ytInitialData');
      const related = initialData ? collectYouTubeVideosFromJson(initialData, 8).filter((v) => v.videoId !== videoId) : [];

      const paragraphs: string[] = [];
      if (vd?.author) paragraphs.push(`Channel: ${vd.author}${vd.viewCount ? ` · ${Number(vd.viewCount).toLocaleString()} views` : ''}`);
      if (vd?.shortDescription) {
        paragraphs.push(...vd.shortDescription.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 8));
      }
      if (paragraphs.length === 0) {
        paragraphs.push('Streaming YouTube video inside Chrome Field Terminal.');
      }

      return {
        url: `https://www.youtube.com/watch?v=${videoId}`,
        status: 200,
        title: rawTitle,
        excerpt: paragraphs[0] || rawTitle,
        paragraphs,
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1`,
        links: [
          { text: '📺 YouTube Home', url: 'https://www.youtube.com/' },
          ...related.map((v) => ({
            text: `▶ ${v.title} (${v.channel})`,
            url: `https://www.youtube.com/watch?v=${v.videoId}`,
          })),
        ],
      };
    } catch {
      return {
        url: `https://www.youtube.com/watch?v=${videoId}`,
        status: 200,
        title: `YouTube Video (${videoId})`,
        excerpt: 'Embedded YouTube player',
        paragraphs: ['Playing YouTube video via Chrome Field Terminal embed.'],
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`,
        links: [{ text: '📺 YouTube Home', url: 'https://www.youtube.com/' }],
      };
    }
  }

  // YouTube Homepage or Search Results (/ or /results?search_query=...)
  const searchQuery = safeUrl.searchParams.get('search_query')?.trim() || '';
  const videos = await fetchYouTubeVideos(searchQuery);
  return {
    url: searchQuery
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`
      : 'https://www.youtube.com/',
    status: 200,
    title: searchQuery ? `YouTube Search: "${searchQuery}"` : 'YouTube — Browse & Watch Videos',
    excerpt: videos.length
      ? `Found ${videos.length} playable YouTube videos. Click any video below to watch it inside the Chrome Terminal!`
      : 'Browse YouTube categories or type a video search in the Chrome address bar.',
    paragraphs: videos.length
      ? videos.map((v, idx) => `${idx + 1}. ${v.title} — ${v.meta || v.channel}`)
      : ['Could not load YouTube feed right now. Try clicking a YouTube category link below or searching a video title.'],
    links: [
      ...videos.map((v) => ({
        text: `▶ ${v.title}`,
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
      })),
      { text: '🔥 Roblox Horror Videos', url: 'https://www.youtube.com/results?search_query=roblox+horror' },
      { text: '🎵 Lofi Music Radio', url: 'https://www.youtube.com/results?search_query=lofi+hip+hop' },
      { text: '🌲 Survival Camping', url: 'https://www.youtube.com/results?search_query=forest+survival+camping' },
    ],
  };
}

// --- WebSocket Room State ---
interface RoomPeer {
  ws: WebSocket;
  state: RemotePlayerState;
}

interface GameRoom {
  code: string;
  peers: Map<string, RoomPeer>;
  structures: BuiltStructure[];
}

const rooms = new Map<string, GameRoom>();

function sanitizeRoomCode(raw: unknown): string {
  const cleaned = String(raw || 'FOREST-1')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  return cleaned || 'FOREST-1';
}

function getOrCreateRoom(code: string): GameRoom {
  let room = rooms.get(code);
  if (!room) {
    room = { code, peers: new Map(), structures: [] };
    rooms.set(code, room);
  }
  return room;
}

function broadcastToRoom(room: GameRoom, payload: unknown, exceptPlayerId?: string): void {
  const json = JSON.stringify(payload);
  for (const [pid, peer] of room.peers.entries()) {
    if (pid === exceptPlayerId) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(json);
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Live Web Search for Craftable Google Chrome Computer
  app.get('/api/chrome-search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.status(400).json({ error: 'Missing query parameter q' });
      return;
    }
    try {
      const results = await runLiveSearch(q);
      res.json({ query: q, results });
    } catch (err) {
      res.status(502).json({
        query: q,
        error: err instanceof Error ? err.message : 'Search lookup failed',
        results: [],
      });
    }
  });

  // Safe Server-Side Web Page Reader for Chrome Computer
  app.get('/api/chrome-fetch', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }
    try {
      let safeUrl = await assertSafeExternalUrl(rawUrl);

      // Unwrap Google /url?q=... redirect safely
      if ((safeUrl.hostname === 'google.com' || safeUrl.hostname.endsWith('.google.com')) && safeUrl.pathname === '/url') {
        const target = safeUrl.searchParams.get('q') || safeUrl.searchParams.get('url');
        if (target && /^https?:\/\//i.test(target)) {
          safeUrl = await assertSafeExternalUrl(target);
        }
      }

      // Direct playable embed for Dead Timber (AI Studio app inside Chrome Terminal!)
      if (safeUrl.hostname.toLowerCase() === 'ai.studio') {
        res.json({
          url: safeUrl.toString(),
          status: 200,
          title: '🌲 DEAD TIMBER — Play Inside Dead Timber',
          excerpt: 'Play DEAD TIMBER right inside your in-game PC! Use Embed View or open in a real browser tab.',
          paragraphs: [
            'DEAD TIMBER is loaded inside your Pinewood Terminal. If your browser allows nested app embedding, play directly in the frame below — or click "Open Original Site in New Tab" at the top.',
          ],
          embedUrl: safeUrl.toString(),
          links: [
            { text: '🔍 Google Search Portal', url: 'https://www.google.com/' },
            { text: '📺 YouTube Official', url: 'https://www.youtube.com/' },
            { text: '🧱 Roblox Official', url: 'https://www.roblox.com/' },
          ],
        });
        return;
      }

      // Rich handlers for Google & YouTube so links and videos actually work inside Chrome Terminal!
      const googleResolved = await resolveGoogleSpecialUrl(safeUrl);
      if (googleResolved) {
        res.json(googleResolved);
        return;
      }
      const ytResolved = await resolveYouTubeSpecialUrl(safeUrl);
      if (ytResolved) {
        res.json(ytResolved);
        return;
      }

      const response = await fetch(safeUrl.toString(), {
        signal: AbortSignal.timeout(8000),
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
        },
      });

      // Handle safe redirect once
      let finalResponse = response;
      let finalUrl = safeUrl.toString();
      if (response.status >= 300 && response.status < 400) {
        const loc = response.headers.get('location');
        if (loc) {
          const nextSafe = await assertSafeExternalUrl(new URL(loc, safeUrl).toString());
          const redirectedGoogle = await resolveGoogleSpecialUrl(nextSafe);
          if (redirectedGoogle) {
            res.json(redirectedGoogle);
            return;
          }
          const redirectedYt = await resolveYouTubeSpecialUrl(nextSafe);
          if (redirectedYt) {
            res.json(redirectedYt);
            return;
          }
          finalUrl = nextSafe.toString();
          finalResponse = await fetch(finalUrl, {
            signal: AbortSignal.timeout(8000),
            redirect: 'manual',
            headers: {
              'User-Agent':
                'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            },
          });
        }
      }

      const contentType = finalResponse.headers.get('content-type') || 'text/html';
      const rawText = (await finalResponse.text()).slice(0, 420_000);
      if (contentType.includes('application/json') || contentType.includes('text/plain')) {
        res.json({
          url: finalUrl,
          status: finalResponse.status,
          title: finalUrl,
          excerpt: rawText.slice(0, 400),
          paragraphs: rawText.split('\n').filter(Boolean).slice(0, 26),
          links: [],
        });
        return;
      }

      const parsed = stripHtmlToReadable(rawText, finalUrl);
      if (parsed.paragraphs.length === 0 && parsed.links.length === 0) {
        parsed.paragraphs = [
          `Loaded ${finalUrl} (HTTP ${finalResponse.status}), which relies on client-side JavaScript rendering. Use "OPEN IN REAL TAB" above to open the full interactive page in your browser.`,
        ];
      }
      res.json({
        url: finalUrl,
        status: finalResponse.status,
        ...parsed,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to fetch requested URL',
      });
    }
  });

  // Safe Allowlisted Proxy for Real v86 x86 VirtualBox Disk & VM State Images (solves CORS)
  app.get('/api/v86-asset/*', async (req, res) => {
    const assetPath = String((req.params as Record<string, string>)[0] || '').replace(/^\/+/, '');
    const allowedPattern =
      /^(reactos_state-v3\.bin\.zst|reactos-v3\/\d+-\d+\.img|windows2\.img|windows101\.img|freedos722\.img|kolibri\.img)$/;
    if (!allowedPattern.test(assetPath)) {
      res.status(403).json({ error: 'Invalid v86 asset path' });
      return;
    }
    try {
      const upstream = await fetch(`https://i.copy.sh/${assetPath}`, {
        signal: AbortSignal.timeout(30_000),
        headers: { 'User-Agent': 'DeadTimberVirtualBoxProxy/1.0' },
      });
      if (!upstream.ok) {
        res.status(upstream.status).json({ error: `Upstream returned HTTP ${upstream.status}` });
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buf);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to stream v86 VM disk image',
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    let activeRoom: GameRoom | null = null;
    let activePlayerId = '';

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type: string;
          roomCode?: string;
          playerId?: string;
          state?: RemotePlayerState;
          structure?: BuiltStructure;
          toolId?: MedicalToolId;
          targetId?: string;
          partId?: BodyPartId;
          fromName?: string;
        };

        if (msg.type === 'mp:join' && msg.playerId) {
          if (activeRoom && activePlayerId) {
            activeRoom.peers.delete(activePlayerId);
            broadcastToRoom(activeRoom, { type: 'mp:peer_leave', playerId: activePlayerId });
          }
          const code = sanitizeRoomCode(msg.roomCode);
          activeRoom = getOrCreateRoom(code);
          activePlayerId = String(msg.playerId).slice(0, 48);

          if (msg.state) {
            activeRoom.peers.set(activePlayerId, { ws, state: msg.state });
          }

          const peers = Array.from(activeRoom.peers.entries())
            .filter(([pid]) => pid !== activePlayerId)
            .map(([, p]) => p.state);

          ws.send(
            JSON.stringify({
              type: 'mp:welcome',
              roomCode: activeRoom.code,
              playerId: activePlayerId,
              peers,
              structures: activeRoom.structures,
            }),
          );

          if (msg.state) {
            broadcastToRoom(activeRoom, { type: 'mp:peer_state', state: msg.state }, activePlayerId);
          }
        } else if (msg.type === 'mp:state' && activeRoom && activePlayerId && msg.state) {
          activeRoom.peers.set(activePlayerId, { ws, state: { ...msg.state, lastSeen: Date.now() } });
          broadcastToRoom(activeRoom, { type: 'mp:peer_state', state: msg.state }, activePlayerId);
        } else if (msg.type === 'mp:structure' && activeRoom && msg.structure) {
          const idx = activeRoom.structures.findIndex((s) => s.id === msg.structure!.id);
          if (idx >= 0) activeRoom.structures[idx] = msg.structure;
          else activeRoom.structures.push(msg.structure);
          broadcastToRoom(activeRoom, { type: 'mp:structure', structure: msg.structure }, activePlayerId);
        } else if (msg.type === 'mp:medical_action' && activeRoom && msg.toolId && msg.targetId) {
          const targetPeer = activeRoom.peers.get(msg.targetId);
          if (targetPeer && targetPeer.ws.readyState === WebSocket.OPEN) {
            targetPeer.ws.send(
              JSON.stringify({
                type: 'mp:medical_action',
                toolId: msg.toolId,
                partId: msg.partId,
                fromId: activePlayerId,
                fromName: msg.fromName || 'Survivor',
              }),
            );
          }
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (activeRoom && activePlayerId) {
        activeRoom.peers.delete(activePlayerId);
        broadcastToRoom(activeRoom, { type: 'mp:peer_leave', playerId: activePlayerId });
        if (activeRoom.peers.size === 0) {
          rooms.delete(activeRoom.code);
        }
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DEAD TIMBER server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
