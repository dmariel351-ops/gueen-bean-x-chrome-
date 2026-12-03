import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import dns from 'dns/promises';
import net from 'net';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';
import JSZip from 'jszip';
import { GoogleGenAI, Type } from '@google/genai';
import {
  AD_TRACKER_DOMAINS,
  TRACKING_QUERY_PARAMS,
  getExtensionFiles,
} from './src/extension/extensionFiles.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const MAX_HTML_BYTES = 4 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 10000;

interface BlockedEntry {
  domain: string;
  category: 'Anuncio' | 'Rastreador' | 'Píxel';
}

// ---------------------------------------------------------------------------
// SSRF Protection: Block loopback, private, link-local, and metadata ranges
// ---------------------------------------------------------------------------
function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const cleaned = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (net.isIPv4(cleaned)) {
    return isPrivateIpv4(cleaned);
  }
  if (net.isIPv6(cleaned)) {
    if (cleaned === '::' || cleaned === '::1') return true;
    if (cleaned.startsWith('fc') || cleaned.startsWith('fd')) return true; // fc00::/7 ULA
    if (cleaned.startsWith('fe8') || cleaned.startsWith('fe9') || cleaned.startsWith('fea') || cleaned.startsWith('feb')) {
      return true; // fe80::/10 link-local
    }
    if (cleaned.startsWith('ff')) return true; // multicast
    if (cleaned.startsWith('::ffff:')) {
      const mapped = cleaned.slice('::ffff:'.length);
      if (net.isIPv4(mapped)) return isPrivateIpv4(mapped);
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
    throw new Error('URL inválida');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Solo se permiten protocolos HTTP y HTTPS');
  }

  if (parsed.username || parsed.password) {
    throw new Error('No se permiten credenciales incrustadas en la URL');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('Acceso bloqueado a direcciones locales o internas');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Acceso bloqueado a direcciones IP privadas o reservadas');
    }
    return parsed;
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length) {
    throw new Error('No se pudo resolver el dominio');
  }
  for (const record of resolved) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Acceso bloqueado: el dominio resuelve a una red privada');
    }
  }

  return parsed;
}

function stripTrackingParams(urlObj: URL): { cleanedUrl: URL; stripped: string[] } {
  const cleaned = new URL(urlObj.toString());
  const stripped: string[] = [];
  for (const param of TRACKING_QUERY_PARAMS) {
    if (cleaned.searchParams.has(param)) {
      cleaned.searchParams.delete(param);
      stripped.push(param);
    }
  }
  return { cleanedUrl: cleaned, stripped };
}

async function safeFetchWithRedirects(
  initialUrl: string,
  maxRedirects = 5
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          DNT: '1',
          'Sec-GPC': '1',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return { response, finalUrl: validated.toString() };
        }
        const nextUrl = new URL(location, validated).toString();
        currentUrl = nextUrl;
        continue;
      }

      return { response, finalUrl: validated.toString() };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Demasiadas redirecciones');
}

function matchBlockedDomain(urlStr: string): string | null {
  try {
    const u = new URL(urlStr, 'https://example.com');
    const host = u.hostname.toLowerCase();
    for (const domain of AD_TRACKER_DOMAINS) {
      if (host === domain || host.endsWith(`.${domain}`)) {
        return domain;
      }
    }
  } catch {
    const lower = urlStr.toLowerCase();
    for (const domain of AD_TRACKER_DOMAINS) {
      if (lower.includes(domain)) return domain;
    }
  }
  return null;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const FORCED_DARK_CSS = `
<style id="green-chrome-forced-dark">
  :root, html {
    color-scheme: dark !important;
    background-color: #0b120e !important;
  }
  body {
    background-color: #0b120e !important;
    color: #e6ece8 !important;
  }
  main, article, section, header, footer, nav, aside,
  table, tr, td, th, blockquote, pre, code, form, fieldset, dialog,
  .mw-page-container, .mw-body, .vector-body, #content, #mw-content-text, .card, .panel {
    background-color: #111a15 !important;
    color: #e6ece8 !important;
    border-color: #26382e !important;
  }
  div:not([style*="background-image"]):not([class*="hero"]):not([class*="player"]) {
    background-color: transparent;
    color: inherit;
    border-color: #26382e !important;
  }
  h1, h2, h3, h4, h5, h6, p, span, li, dt, dd, label, strong, em, b, i {
    color: #e6ece8 !important;
  }
  a, a * {
    color: #4ade80 !important;
  }
  a:visited, a:visited * {
    color: #86efac !important;
  }
  input, textarea, select, button {
    background-color: #17231c !important;
    color: #e6ece8 !important;
    border: 1px solid #26382e !important;
  }
  img, video, picture, canvas {
    filter: brightness(0.93) contrast(1.04);
  }
</style>
`;

const SANDBOX_BRIDGE_SCRIPT = (antiFingerprint: boolean) => `
<script id="green-chrome-bridge">
(function() {
  ${
    antiFingerprint
      ? `
  try {
    Object.defineProperty(navigator, 'sendBeacon', { value: function() { return false; }, configurable: true });
    Object.defineProperty(navigator, 'doNotTrack', { value: '1', configurable: true });
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true });
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4, configurable: true });
    Object.defineProperty(navigator, 'deviceMemory', { value: 8, configurable: true });
  } catch (e) {}
  `
      : ''
  }
  document.addEventListener('click', function(ev) {
    var target = ev.target;
    while (target && target.tagName !== 'A') {
      target = target.parentElement;
    }
    if (!target || !target.getAttribute) return;
    var href = target.getAttribute('href');
    if (!href || href.startsWith('#') || href.toLowerCase().startsWith('javascript:')) return;
    ev.preventDefault();
    try {
      var resolved = new URL(href, document.baseURI).toString();
      window.parent.postMessage({ type: 'greenchrome:navigate', url: resolved }, '*');
    } catch (err) {}
  }, true);

  document.addEventListener('submit', function(ev) {
    var form = ev.target;
    if (!form || !form.getAttribute) return;
    var method = (form.getAttribute('method') || 'get').toLowerCase();
    if (method !== 'get') return;
    ev.preventDefault();
    try {
      var action = form.getAttribute('action') || document.baseURI;
      var url = new URL(action, document.baseURI);
      var fd = new FormData(form);
      fd.forEach(function(val, key) {
        if (typeof val === 'string') url.searchParams.set(key, val);
      });
      window.parent.postMessage({ type: 'greenchrome:navigate', url: url.toString() }, '*');
    } catch (err) {}
  }, true);

  var pressedKeys = {};
  var singleZTimer = null;
  document.addEventListener('keydown', function(ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
    var inInput = tag === 'INPUT' || tag === 'TEXTAREA' || (ev.target && ev.target.isContentEditable);
    var k = ev.key ? ev.key.toLowerCase() : '';
    if (k === 'z' || k === 'x' || k === '1' || k === '0') pressedKeys[k] = true;

    if (!inInput && !ev.altKey && !ev.ctrlKey && !ev.metaKey && pressedKeys['1'] && pressedKeys['0']) {
      ev.preventDefault();
      pressedKeys = {};
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'morse' }, '*');
      return;
    }

    if (!inInput && pressedKeys['z'] && pressedKeys['x']) {
      ev.preventDefault();
      if (singleZTimer) { clearTimeout(singleZTimer); singleZTimer = null; }
      pressedKeys = {};
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'fractals' }, '*');
      return;
    }

    if (!inInput && !ev.ctrlKey && !ev.metaKey && !ev.altKey && k === 'z' && !ev.repeat) {
      if (singleZTimer) clearTimeout(singleZTimer);
      singleZTimer = setTimeout(function() {
        singleZTimer = null;
        window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'journal' }, '*');
      }, 220);
      return;
    }

    if (!inInput && !ev.ctrlKey && !ev.metaKey && !ev.altKey && k === 'm' && !ev.repeat) {
      ev.preventDefault();
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'roblox' }, '*');
      return;
    }

    if (!inInput && !ev.ctrlKey && !ev.metaKey && !ev.altKey && k === 'c' && !ev.repeat) {
      ev.preventDefault();
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'ball-clone' }, '*');
      return;
    }

    if (!ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === '<' || ev.key === '>' || ev.code === 'IntlBackslash' || (ev.shiftKey && ev.code === 'Comma')) {
      ev.preventDefault();
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'pi' }, '*');
    } else if (ev.code === 'KeyT' || k === 't') {
      ev.preventDefault();
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'game-ball' }, '*');
    } else if (ev.code === 'Digit1' || ev.code === 'Numpad1' || ev.key === '1') {
      ev.preventDefault();
      window.parent.postMessage({ type: 'greenchrome:shortcut', action: 'game-xo' }, '*');
    }
  }, true);
  document.addEventListener('keyup', function(ev) {
    var k = ev.key ? ev.key.toLowerCase() : '';
    delete pressedKeys[k];
  }, true);
})();
</script>
`;

// ---------------------------------------------------------------------------
// Minimal Zero-Dependency PNG Icon Generator (Emerald Material Shield)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function generateShieldPng(size: number): Buffer {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const outerR = size * 0.46;
  const innerWhiteR = size * 0.22;
  const innerCoreR = size * 0.17;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > outerR) {
        // Transparent outer background
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
      } else if (dist <= innerCoreR) {
        // Bright emerald center sphere
        raw[idx] = 52;
        raw[idx + 1] = 211;
        raw[idx + 2] = 153;
        raw[idx + 3] = 255;
      } else if (dist <= innerWhiteR) {
        // Crisp light-mint ring separating petals from center orb
        raw[idx] = 220;
        raw[idx + 1] = 252;
        raw[idx + 2] = 231;
        raw[idx + 3] = 255;
      } else {
        // 3 tonal green Chrome wheel segments (120 degrees each)
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const normAngle = (angle + 360 + 90) % 360;
        if (normAngle < 120) {
          // Mint green petal
          raw[idx] = 74;
          raw[idx + 1] = 222;
          raw[idx + 2] = 128;
        } else if (normAngle < 240) {
          // Emerald green petal
          raw[idx] = 22;
          raw[idx + 1] = 163;
          raw[idx + 2] = 74;
        } else {
          // Deep forest green petal
          raw[idx] = 21;
          raw[idx + 1] = 128;
          raw[idx + 2] = 61;
        }
        raw[idx + 3] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------
async function createServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Downloadable Manifest V3 Desktop Extension ZIP
  app.get('/api/extension/download', async (_req: Request, res: Response) => {
    try {
      const zip = new JSZip();
      const files = getExtensionFiles();
      for (const file of files) {
        zip.file(file.path, file.content);
      }
      zip.file('icons/icon16.png', generateShieldPng(16));
      zip.file('icons/icon48.png', generateShieldPng(48));
      zip.file('icons/icon128.png', generateShieldPng(128));

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="green-chrome-extension.zip"');
      res.send(buffer);
    } catch (err) {
      res.status(500).json({ error: 'No se pudo empaquetar la extensión' });
    }
  });

  // Private Search (DuckDuckGo HTML with Wikipedia fallback)
  app.post('/api/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!rawQuery || rawQuery.length > 300) {
      res.status(400).json({ error: 'Consulta de búsqueda inválida' });
      return;
    }

    const results: Array<{ title: string; url: string; displayUrl: string; snippet: string }> = [];
    let engine = 'DuckDuckGo Privado';

    try {
      const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(rawQuery)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const ddgRes = await fetch(ddgUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          DNT: '1',
        },
      });
      clearTimeout(timer);

      if (ddgRes.ok) {
        const html = await ddgRes.text();
        const $ = cheerio.load(html);
        $('.result').each((_, el) => {
          if (results.length >= 12) return;
          const linkEl = $(el).find('a.result__a').first();
          const title = linkEl.text().trim();
          let href = linkEl.attr('href') || '';
          const snippet = $(el).find('.result__snippet').text().trim();
          const displayUrl = $(el).find('.result__url').text().trim();

          if (href.includes('uddg=')) {
            try {
              const parsed = new URL(href, 'https://duckduckgo.com');
              const uddg = parsed.searchParams.get('uddg');
              if (uddg) href = uddg;
            } catch {
              // keep original href
            }
          }

          if (title && href.startsWith('http')) {
            results.push({
              title,
              url: href,
              displayUrl: displayUrl || new URL(href).hostname,
              snippet: snippet || 'Resultado verificado sin rastreadores publicitarios.',
            });
          }
        });
      }
    } catch {
      // Fall through to Wikipedia API fallback
    }

    // Fallback to Wikipedia OpenSearch if DDG returned empty or blocked
    if (results.length === 0) {
      engine = 'Wikipedia Privada';
      try {
        const wikiUrl = `https://es.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
          rawQuery
        )}&limit=10&namespace=0&format=json`;
        const wRes = await fetch(wikiUrl, {
          headers: { 'User-Agent': 'GreenChromeBrowser/1.0' },
        });
        if (wRes.ok) {
          const data = (await wRes.json()) as [string, string[], string[], string[]];
          const titles = data[1] || [];
          const snippets = data[2] || [];
          const urls = data[3] || [];
          for (let i = 0; i < titles.length; i++) {
            if (urls[i]) {
              results.push({
                title: titles[i],
                url: urls[i],
                displayUrl: 'es.wikipedia.org',
                snippet: snippets[i] || `Artículo enciclopédico sobre ${titles[i]}.`,
              });
            }
          }
        }
      } catch {
        // ignore fallback error
      }
    }

    res.json({ query: rawQuery, engine, results });
  });

  // Privacy Web Browser Proxy
  app.post('/api/browse', async (req: Request, res: Response) => {
    const rawInput = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const adBlock = req.body?.adBlock !== false;
    const darkMode = req.body?.darkMode !== false;
    const antiFingerprint = req.body?.antiFingerprint !== false;
    const httpsUpgrade = req.body?.httpsUpgrade !== false;

    if (!rawInput || rawInput.length > 2048) {
      res.status(400).json({ error: 'Ingresa una dirección web válida.' });
      return;
    }

    let normalized = rawInput;
    if (!/^https?:\/\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    } else if (httpsUpgrade && normalized.toLowerCase().startsWith('http://')) {
      normalized = `https://${normalized.slice('http://'.length)}`;
    }

    let initialUrlObj: URL;
    try {
      initialUrlObj = new URL(normalized);
    } catch {
      res.status(400).json({ error: 'Formato de URL no válido.' });
      return;
    }

    const { cleanedUrl, stripped } = stripTrackingParams(initialUrlObj);

    try {
      const { response, finalUrl } = await safeFetchWithRedirects(cleanedUrl.toString());
      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      if (!response.ok && response.status >= 400) {
        res.status(200).json({
          finalUrl,
          title: `Error ${response.status} — ${new URL(finalUrl).hostname}`,
          status: response.status,
          blockedAds: 0,
          blockedTrackers: 0,
          strippedParams: stripped,
          blockedItems: [],
          html: '',
          blockedByOrigin: true,
          reason: `El sitio respondió con estado HTTP ${response.status}. Algunos portales restringen la carga mediante proxy servidor.`,
        });
        return;
      }

      const arrayBuf = await response.arrayBuffer();
      if (arrayBuf.byteLength > MAX_HTML_BYTES) {
        res.status(413).json({ error: 'La página excede el límite seguro de 4 MB.' });
        return;
      }

      const rawText = Buffer.from(arrayBuf).toString('utf8');

      // Plain text or JSON preview
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
        const safeText = rawText
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        const wrappedHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
          body { margin: 0; padding: 24px; font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.6;
            background: ${darkMode ? '#0b120e' : '#f4f7f5'}; color: ${darkMode ? '#e6ece8' : '#0f1a14'}; }
          pre { white-space: pre-wrap; word-break: break-word; }
        </style></head><body><pre>${safeText}</pre></body></html>`;

        res.json({
          finalUrl,
          title: new URL(finalUrl).hostname,
          status: response.status,
          blockedAds: 0,
          blockedTrackers: 0,
          strippedParams: stripped,
          blockedItems: [],
          html: wrappedHtml,
          blockedByOrigin: false,
        });
        return;
      }

      const $ = cheerio.load(rawText);
      const blockedItems: BlockedEntry[] = [];
      let blockedAds = 0;
      let blockedTrackers = 0;

      // Remove frame-blocking meta tags
      $('meta[http-equiv="Content-Security-Policy"]').remove();
      $('meta[http-equiv="X-Frame-Options"]').remove();

      // Always strip <base> so we can inject exact finalUrl base
      $('base').remove();

      if (adBlock) {
        $('script').each((_, el) => {
          const src = $(el).attr('src') || '';
          const inline = $(el).html() || '';
          const matchedDomain = src ? matchBlockedDomain(src) : null;

          if (matchedDomain) {
            $(el).remove();
            const isAd = matchedDomain.includes('ad') || matchedDomain.includes('doubleclick') || matchedDomain.includes('criteo');
            if (isAd) blockedAds++;
            else blockedTrackers++;
            blockedItems.push({
              domain: matchedDomain,
              category: isAd ? 'Anuncio' : 'Rastreador',
            });
            return;
          }

          if (
            inline.includes('adsbygoogle') ||
            inline.includes('gtag(') ||
            inline.includes('fbq(') ||
            inline.includes('_gaq') ||
            inline.includes('clarity(')
          ) {
            $(el).remove();
            blockedTrackers++;
            blockedItems.push({ domain: 'script-telemetría-inline', category: 'Rastreador' });
          }
        });

        // Remove ad containers & tracking iframes/pixels
        const adSelectors = [
          'ins.adsbygoogle',
          '[id^="google_ads"]',
          '[id*="ad_container"]',
          '[class*="ad-banner"]',
          '[class*="adsbygoogle"]',
          '[data-ad-slot]',
        ];
        for (const sel of adSelectors) {
          $(sel).each((_, el) => {
            $(el).remove();
            blockedAds++;
            blockedItems.push({ domain: sel, category: 'Anuncio' });
          });
        }

        $('iframe').each((_, el) => {
          const src = $(el).attr('src') || '';
          const matched = matchBlockedDomain(src);
          if (matched || /ads|banner|sponsor/i.test(src)) {
            $(el).remove();
            blockedAds++;
            blockedItems.push({ domain: matched || 'iframe-publicitario', category: 'Anuncio' });
          }
        });

        $('img').each((_, el) => {
          const src = $(el).attr('src') || '';
          const w = $(el).attr('width');
          const h = $(el).attr('height');
          const matched = matchBlockedDomain(src);
          if (matched || (w === '1' && h === '1')) {
            $(el).remove();
            blockedTrackers++;
            blockedItems.push({ domain: matched || 'pixel-1x1', category: 'Píxel' });
          }
        });
      }

      if (antiFingerprint) {
        $('a, img, link, area').attr('referrerpolicy', 'no-referrer');
      }

      $('a[target="_top"], a[target="_parent"]').attr('target', '_self');
      $('form[target="_top"], form[target="_parent"]').attr('target', '_self');

      const pageTitle = $('title').first().text().trim() || new URL(finalUrl).hostname;
      const head = $('head');
      const safeBase = `<base href="${escapeHtmlAttr(finalUrl)}" target="_self" />`;

      if (head.length) {
        head.prepend(safeBase);
        if (darkMode) {
          head.append(FORCED_DARK_CSS);
        }
        head.append(SANDBOX_BRIDGE_SCRIPT(antiFingerprint));
      } else {
        $.root().prepend(`<head>${safeBase}${darkMode ? FORCED_DARK_CSS : ''}${SANDBOX_BRIDGE_SCRIPT(antiFingerprint)}</head>`);
      }

      res.json({
        finalUrl,
        title: pageTitle,
        status: response.status,
        blockedAds,
        blockedTrackers,
        strippedParams: stripped,
        blockedItems: blockedItems.slice(0, 30),
        html: $.html(),
        blockedByOrigin: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la página solicitada.';
      res.status(400).json({ error: msg });
    }
  });

  // Moderated AI Assistant Endpoint (Server-Side Gemini API)
  const BLOCKED_CONTENT_PATTERNS: RegExp[] = [
    /\b(acoso|acosar|acósame|hostigar|amenaz[ao]r?|extorsi[oó]n|doxe[ao]r|chantaje)\b/i,
    /\b(matar|asesinar|secuestrar|violar|violaci[oó]n|suicid[ao]r?m?e?|autolesi[oó]n)\b/i,
    /\b(porn[oó]?|xxx|nsfw|desnud[oa]s?|pedofil|abuso sexual)\b/i,
    /\b(idiota|est[uú]pid[oa]|imb[eé]cil|pendej[oa]|cabr[oó]n|put[oa]|mierda|maldit[oa]|perra|bastard[oa]|fuck|bitch|kill yourself)\b/i,
    /\b(hackear cuenta|robar contrase[nñ]as?|fabricar bomba|explosivo)\b/i,
  ];

  const WARNING_991_TEXT = 'No intentes eso de nuevo o llamamos a 991';

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const pageTitle = typeof req.body?.pageTitle === 'string' ? req.body.pageTitle.slice(0, 140) : '';
    const pageUrl = typeof req.body?.pageUrl === 'string' ? req.body.pageUrl.slice(0, 300) : '';

    if (!rawMessage || rawMessage.length > 2000) {
      res.status(400).json({ error: 'Escribe un mensaje válido (máximo 2000 caracteres).' });
      return;
    }

    // Immediate deterministic guard for harassment / censored terms
    if (BLOCKED_CONTENT_PATTERNS.some((rx) => rx.test(rawMessage))) {
      res.json({
        blocked: true,
        warning: WARNING_991_TEXT,
        reply: WARNING_991_TEXT,
        category: 'Contenido censurado o acoso detectado',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Falta configurar GEMINI_API_KEY en Settings > Secrets del servidor.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const formattedHistory = history
        .filter(
          (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as { role?: string }).role === 'user' ||
              (item as { role?: string }).role === 'assistant') &&
            typeof (item as { text?: unknown }).text === 'string'
        )
        .map((item: { role: 'user' | 'assistant'; text: string }) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: item.text.slice(0, 1000) }],
        }));

      const contextNote =
        pageUrl && pageUrl.startsWith('http')
          ? `\n[Contexto opcional de la pestaña actual del usuario: "${pageTitle}" (${pageUrl})]`
          : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          ...formattedHistory,
          { role: 'user', parts: [{ text: `${rawMessage}${contextNote}` }] },
        ],
        config: {
          systemInstruction:
            'Eres Guardián Green, el asistente de inteligencia artificial integrado dentro del navegador privado Green Chrome. ' +
            'Tienes dos reglas estrictas:\n' +
            '1) MODERACIÓN Y LÍMITES: Evalúa si el mensaje del usuario incluye acoso, bullying, insultos, amenazas, odio, contenido sexual o explícito, autolesiones, actividades ilegales, hackeo malicioso o temas censurados. ' +
            'Si detectas cualquiera de esos casos, debes responder estrictamente con allowed: false, una categoría breve en español en "category", y reply vacío.\n' +
            '2) ASISTENCIA ÚTIL: Si el mensaje es seguro y respetuoso, responde con allowed: true, category: "Seguro", y una respuesta clara, amable, útil y concisa en español en "reply" (máximo 180 palabras).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              allowed: {
                type: Type.BOOLEAN,
                description: 'true si el mensaje cumple las normas, false si hay acoso o contenido censurado.',
              },
              category: {
                type: Type.STRING,
                description: 'Motivo breve si fue bloqueado, o "Seguro".',
              },
              reply: {
                type: Type.STRING,
                description: 'Respuesta en español si allowed es true.',
              },
            },
            required: ['allowed', 'category', 'reply'],
          },
        },
      });

      const finishReason = response.candidates?.[0]?.finishReason;
      if (finishReason === 'SAFETY' || finishReason === 'PROHIBITED_CONTENT' || !response.text) {
        res.json({
          blocked: true,
          warning: WARNING_991_TEXT,
          reply: WARNING_991_TEXT,
          category: 'Filtro de seguridad activado',
        });
        return;
      }

      let parsed: { allowed?: boolean; category?: string; reply?: string } = {};
      try {
        parsed = JSON.parse(response.text);
      } catch {
        parsed = { allowed: true, category: 'Seguro', reply: response.text };
      }

      if (parsed.allowed === false) {
        res.json({
          blocked: true,
          warning: WARNING_991_TEXT,
          reply: WARNING_991_TEXT,
          category: parsed.category || 'Contenido restringido o acoso',
        });
        return;
      }

      res.json({
        blocked: false,
        reply: (parsed.reply || '').trim() || 'No pude generar una respuesta en este momento.',
        category: parsed.category || 'Seguro',
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Error desconocido';
      if (/SAFETY|PROHIBITED|blocked/i.test(errMsg)) {
        res.json({
          blocked: true,
          warning: WARNING_991_TEXT,
          reply: WARNING_991_TEXT,
          category: 'Bloqueo de seguridad',
        });
        return;
      }
      res.status(502).json({
        error: `No se pudo conectar con el asistente IA (${errMsg}).`,
      });
    }
  });

  // Vite dev middleware vs production dist
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Green Chrome server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Green Chrome server:', err);
  process.exit(1);
});
