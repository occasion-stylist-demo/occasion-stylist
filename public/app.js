// The page is deliberately thin: it sends the sentence, then draws exactly what
// the server returns. No styling logic lives here, so the numbers on screen are
// the numbers the server checked.

const EXAMPLES = [
  'Diwali dinner, budget 5k, in three days',
  'Wedding reception for my husband, 6000, this weekend',
  'Brunch on Sunday, olive, under 2500, size M',
  'Office look, 3000, size L',
  'Party tonight, 2000',
];

const COLOURS = {
  maroon: '#6d1f2c', emerald: '#1f6b4a', indigo: '#2c3a70', ivory: '#f2ebdd',
  black: '#1b1a18', champagne: '#e6d3b3', sand: '#d8c6a8', charcoal: '#3b3b3d',
  white: '#ffffff', olive: '#5f6a34', navy: '#1f2d4d', gold: '#c49a3f',
  silver: '#b8bcc0', tan: '#b1834f', cream: '#f3ead6', 'bottle green': '#1f4437',
  'off white': '#f5efe2', fuchsia: '#a5216f', 'dark brown': '#4a2f22',
  'gold tone': '#c9a24a', 'deep maroon': '#5c1a24',
};

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

function swatch(colour) {
  const key = String(colour || '').toLowerCase();
  const hex = COLOURS[key] || Object.entries(COLOURS).find(([k]) => key.includes(k))?.[1] || '#ded6c8';
  const s = el('div', 'swatch');
  s.style.background = hex;
  s.title = colour;
  return s;
}

function money(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function renderChips() {
  const box = $('chips');
  EXAMPLES.forEach((text) => {
    const b = el('button', 'chip', text);
    b.type = 'button';
    b.addEventListener('click', () => { $('brief').value = text; ask(); });
    box.appendChild(b);
  });
}

async function health() {
  const pill = $('status');
  try {
    const r = await fetch('/api/health');
    const d = await r.json();
    if (d.keyConfigured) {
      pill.textContent = `Sarvam ${d.models.chat}`;
      pill.className = 'pill live';
      pill.title = `Chat ${d.models.chat}, speech ${d.models.speechToText}, voice ${d.models.textToSpeech}`;
    } else {
      pill.textContent = 'demo mode, no key';
      pill.className = 'pill demo';
      pill.title = 'Rules are picking instead of the model. Add SARVAM_API_KEY to switch.';
    }
  } catch {
    pill.textContent = 'server offline';
    pill.className = 'pill demo';
  }
}

function showError(msg) {
  const box = $('error');
  box.textContent = msg;
  box.hidden = false;
}

function clearError() {
  $('error').hidden = true;
}

function render(data) {
  $('result').hidden = false;
  $('headline').textContent = data.headline || 'Your outfit';
  $('note').textContent = data.note || '';

  const checks = $('checks');
  checks.replaceChildren();
  (data.checks || []).forEach((c) => {
    const li = el('li', c.status || 'info');
    li.appendChild(el('span', 'dot'));
    li.appendChild(el('span', 'label', c.label));
    li.appendChild(el('span', 'detail', c.detail));
    checks.appendChild(li);
  });

  const picks = $('picks');
  picks.replaceChildren();
  (data.picks || []).forEach((p) => {
    const li = el('li', 'pick');
    li.appendChild(swatch(p.item.colour));
    const mid = el('div');
    mid.appendChild(el('div', 'slot', `${p.slotLabel} · ${p.item.brand}`));
    mid.appendChild(el('div', 'pick-name', p.item.name));
    mid.appendChild(el('div', 'pick-meta', `${p.item.colour} · ${p.item.fabric} · size ${p.size} · lands in ${p.item.deliveryDays} day${p.item.deliveryDays === 1 ? '' : 's'}`));
    if (p.why) mid.appendChild(el('div', 'pick-why', p.why));
    li.appendChild(mid);
    li.appendChild(el('div', 'pick-price', money(p.item.price)));
    picks.appendChild(li);
  });

  $('total').textContent = money(data.total);

  $('trace-source').textContent = data.source === 'rules'
    ? 'Picked by rules on the server, because no Sarvam key is configured.'
    : `Picked by ${data.model || 'the Sarvam chat model'}, then re-checked against the catalogue on the server.`;
  $('trace-brief').textContent = JSON.stringify(data.brief, null, 2);

  const rej = $('trace-rejected');
  rej.replaceChildren();
  if (data.rejected && data.rejected.length) {
    rej.appendChild(el('p', 'trace-line', 'Picks the server refused:'));
    const ul = el('ul', 'rej');
    data.rejected.forEach((r) => ul.appendChild(el('li', '', `${r.id}: ${r.reason}`)));
    rej.appendChild(ul);
  }
}

async function ask() {
  const text = $('brief').value.trim();
  if (!text) { showError('Say what the occasion is first.'); return; }
  clearError();
  const btn = $('go');
  btn.disabled = true;
  btn.textContent = 'Styling…';
  try {
    const r = await fetch('/api/style', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || `Request failed (${r.status})`);
    render(data);
  } catch (err) {
    showError(String(err.message || err));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Style me';
  }
}

// Voice input: record a clip, send it to Saaras on the server, drop the transcript in the box.
let recorder = null;
let chunks = [];

async function toggleMic() {
  const mic = $('mic');
  if (recorder && recorder.state === 'recording') {
    recorder.stop();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    showError('This browser cannot record audio. Type the occasion instead.');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recorder = new MediaRecorder(stream);
    chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      mic.classList.remove('rec');
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      $('hint').textContent = 'Transcribing with Saaras…';
      try {
        const r = await fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Transcription failed');
        $('brief').value = d.transcript || '';
        $('hint').textContent = d.language ? `Heard (${d.language}). Press Style me.` : 'Press Style me.';
        if (d.transcript) ask();
      } catch (err) {
        $('hint').textContent = 'Voice input did not work. Type instead.';
        showError(String(err.message || err));
      }
    };
    recorder.start();
    mic.classList.add('rec');
    $('hint').textContent = 'Recording… tap the mic again to stop.';
  } catch {
    showError('Microphone permission was refused. Type the occasion instead.');
  }
}

$('go').addEventListener('click', ask);
$('mic').addEventListener('click', toggleMic);
$('brief').addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });

renderChips();
health();

// A shared link can carry the question: /?q=Diwali%20dinner,%20budget%205k
const params = new URLSearchParams(location.search);
const q = params.get('q');
if (params.get('trace') === '1') document.querySelector('.trace').open = true;
if (q) { $('brief').value = q; ask(); }
