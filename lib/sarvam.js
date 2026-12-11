// Thin client for Sarvam's APIs. One key covers chat, speech-to-text and text-to-speech.
// Chat: POST https://api.sarvam.ai/v2/chat/completions  (OpenAI-compatible shape)
// STT:  POST https://api.sarvam.ai/speech-to-text       (multipart, saaras:v4)
// TTS:  POST https://api.sarvam.ai/text-to-speech       (bulbul)

const BASE = 'https://api.sarvam.ai';
export const CHAT_MODEL = 'sarvam-105b';
export const STT_MODEL = 'saaras:v4';
export const TTS_MODEL = 'bulbul:v2';

export function keyPresent() {
  return Boolean(process.env.SARVAM_API_KEY && process.env.SARVAM_API_KEY.trim());
}

function key() {
  const k = (process.env.SARVAM_API_KEY || '').trim();
  if (!k) throw new Error('SARVAM_API_KEY is not set');
  return k;
}

async function withTimeout(fn, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fn(ctl.signal);
  } finally {
    clearTimeout(t);
  }
}

// Ask the chat model for JSON and parse it, tolerating code fences and stray prose.
export async function chatJSON({ system, user, maxTokens = 700, reasoningEffort = 'low', timeoutMs = 22000 }) {
  const body = {
    model: CHAT_MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: 0.2,
    max_tokens: maxTokens,
  };
  if (reasoningEffort) body.reasoning_effort = reasoningEffort;

  const res = await withTimeout(
    (signal) =>
      fetch(`${BASE}/v2/chat/completions`, {
        method: 'POST',
        headers: { 'api-subscription-key': key(), 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      }),
    timeoutMs
  );

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Sarvam chat ${res.status}: ${text.slice(0, 300)}`);
  }
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`Sarvam chat returned non-JSON: ${text.slice(0, 200)}`);
  }
  const content = payload?.choices?.[0]?.message?.content ?? '';
  return { content, raw: payload };
}

// Pull the first JSON object out of a model reply.
export function extractJSON(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

// Speech to text. Accepts a Buffer of audio and its mime type.
export async function transcribe(buffer, mimeType, { mode = 'codemix', language = 'unknown' } = {}) {
  const form = new FormData();
  const ext = mimeType.includes('webm') ? 'webm' : mimeType.includes('mp4') ? 'm4a' : mimeType.includes('wav') ? 'wav' : 'ogg';
  form.append('file', new Blob([buffer], { type: mimeType }), `clip.${ext}`);
  form.append('model', STT_MODEL);
  form.append('mode', mode);
  form.append('language_code', language);

  const res = await withTimeout(
    (signal) =>
      fetch(`${BASE}/speech-to-text`, {
        method: 'POST',
        headers: { 'api-subscription-key': key() },
        body: form,
        signal,
      }),
    30000
  );
  const text = await res.text();
  if (!res.ok) throw new Error(`Sarvam STT ${res.status}: ${text.slice(0, 300)}`);
  const data = JSON.parse(text);
  return { transcript: data.transcript || '', language: data.language_code || null, raw: data };
}

export async function speak(text, { language = 'en-IN', speaker = 'anushka' } = {}) {
  const res = await withTimeout(
    (signal) =>
      fetch(`${BASE}/text-to-speech`, {
        method: 'POST',
        headers: { 'api-subscription-key': key(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 480), target_language_code: language, speaker, model: TTS_MODEL }),
        signal,
      }),
    25000
  );
  const text2 = await res.text();
  if (!res.ok) throw new Error(`Sarvam TTS ${res.status}: ${text2.slice(0, 300)}`);
  const data = JSON.parse(text2);
  const b64 = (data.audios && data.audios[0]) || '';
  return { audioBase64: b64, mime: 'audio/wav' };
}
