// Local server and any host that runs `npm start` (Render, Railway, a VM).
// Serves ./public and hands /api/* to the shared handler.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

import { handleApi } from './lib/app.js';
import { keyPresent } from './lib/sarvam.js';

const PORT = process.env.PORT || 3000;
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

async function serveStatic(res, urlPath) {
  const clean = normalize(urlPath.split('?')[0]).replace(/^(\.\.[/\\])+/, '');
  const file = join(PUBLIC, clean === '/' ? 'index.html' : clean);
  if (!file.startsWith(PUBLIC)) { res.writeHead(403).end('forbidden'); return; }
  try {
    const buf = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  } catch {
    const buf = await readFile(join(PUBLIC, 'index.html'));
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(buf);
  }
}

const server = createServer(async (req, res) => {
  const url = req.url || '/';
  if (url.startsWith('/api/')) return handleApi(req, res);
  if (req.method === 'GET') return serveStatic(res, url);
  res.writeHead(404).end('not found');
});

server.listen(PORT, () => {
  const key = keyPresent() ? 'Sarvam key found' : 'no key, running in demo mode';
  console.log(`Occasion Stylist on http://localhost:${PORT} (${key})`);
});
