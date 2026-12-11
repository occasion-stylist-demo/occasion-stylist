// The /api routes, shared by the local server and the serverless function.
// Nothing here trusts the client: the catalogue, the prices and the checks all
// live on the server.

import { CATALOG } from './catalog.js';
import { styleWithModel, CHAT_MODEL } from './agent.js';
import { keyPresent, transcribe, speak, STT_MODEL, TTS_MODEL } from './sarvam.js';

function json(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(payload);
}

async function readBody(req, limit = 8 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('body too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function handleApi(req, res) {
  const url = req.url || '/';
  try {
    if (req.method === 'GET' && url.startsWith('/api/health')) {
      return json(res, 200, {
        ok: true,
        keyConfigured: keyPresent(),
        models: { chat: CHAT_MODEL, speechToText: STT_MODEL, textToSpeech: TTS_MODEL },
        catalogueSize: CATALOG.length,
      });
    }

    if (req.method === 'GET' && url.startsWith('/api/catalogue')) {
      return json(res, 200, { items: CATALOG });
    }

    if (req.method === 'POST' && url.startsWith('/api/style')) {
      const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
      const text = String(body.text || '').slice(0, 400).trim();
      if (!text) return json(res, 400, { error: 'say what the occasion is' });
      const started = Date.now();
      const result = await styleWithModel(text, new Date());
      return json(res, 200, { ...result, ms: Date.now() - started });
    }

    if (req.method === 'POST' && url.startsWith('/api/transcribe')) {
      if (!keyPresent()) return json(res, 503, { error: 'No Sarvam key configured, so voice input is off. Type instead.' });
      const buf = await readBody(req, 6 * 1024 * 1024);
      const mime = req.headers['content-type'] || 'audio/webm';
      const out = await transcribe(buf, mime, { mode: 'codemix' });
      return json(res, 200, out);
    }

    if (req.method === 'POST' && url.startsWith('/api/speak')) {
      if (!keyPresent()) return json(res, 503, { error: 'No Sarvam key configured, so speech is off.' });
      const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
      const out = await speak(String(body.text || ''), { language: body.language || 'en-IN' });
      return json(res, 200, out);
    }

    if (req.method === 'GET') return serveStatic(res, url);
    return json(res, 404, { error: 'not found' });
  } catch (err) {
    return json(res, 500, { error: String(err.message || err).slice(0, 300) });
  }
}
