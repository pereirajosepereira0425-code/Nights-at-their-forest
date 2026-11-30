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
      const results: Array<{ title: string; url: string; snippet: string; source: string }> = [];

      // Query DuckDuckGo Instant Answer JSON + Wikipedia API in parallel
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`;
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=6&utf8=1`;

      const [ddgResp, wikiResp] = await Promise.allSettled([
        fetch(ddgUrl, { signal: AbortSignal.timeout(6500), headers: { 'User-Agent': 'DeadTimberChromeTerminal/1.0' } }),
        fetch(wikiUrl, { signal: AbortSignal.timeout(6500), headers: { 'User-Agent': 'DeadTimberChromeTerminal/1.0' } }),
      ]);

      if (ddgResp.status === 'fulfilled' && ddgResp.value.ok) {
        try {
          const ddgText = await ddgResp.value.text();
          if (ddgText.trim().startsWith('{')) {
            const ddg = JSON.parse(ddgText) as {
              Heading?: string;
              AbstractText?: string;
              AbstractURL?: string;
              RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
            };
            if (ddg.AbstractText && ddg.AbstractURL) {
              results.push({
                title: ddg.Heading || q,
                url: ddg.AbstractURL,
                snippet: ddg.AbstractText,
                source: 'Google / DDG Answer',
              });
            }
            if (Array.isArray(ddg.RelatedTopics)) {
              for (const topic of ddg.RelatedTopics.slice(0, 4)) {
                if (topic.Text && topic.FirstURL) {
                  results.push({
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

      if (wikiResp.status === 'fulfilled' && wikiResp.value.ok) {
        try {
          const wikiText = await wikiResp.value.text();
          if (wikiText.trim().startsWith('{')) {
            const wiki = JSON.parse(wikiText) as {
              query?: { search?: Array<{ title: string; snippet: string; pageid: number }> };
            };
            const list = wiki.query?.search ?? [];
            for (const item of list) {
              results.push({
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

      // Direct Google Search fallback card
      results.push({
        title: `Search "${q}" directly on Google.com`,
        url: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
        snippet: `Open live Google Search results or fetch readable pages for "${q}".`,
        source: 'Google Search',
      });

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
      const safeUrl = await assertSafeExternalUrl(rawUrl);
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
