// Turning one sentence into a structured brief.
// Rules parse it first so the app works with no key at all; when a key is present
// the model gets the sentence and returns the same shape, and we keep whichever
// fields the model fills more confidently.

import { STYLE_WORDS } from './catalog.js';

const OCCASION_WORDS = [
  ['diwali', ['diwali', 'deepavali']],
  ['wedding', ['wedding', 'shaadi', 'reception', 'sangeet', 'engagement']],
  ['festive', ['festive', 'festival', 'puja', 'pooja', 'navratri', 'eid', 'christmas']],
  ['party', ['party', 'cocktail', 'birthday', 'night out']],
  ['office', ['office', 'work', 'interview', 'presentation']],
  ['brunch', ['brunch', 'lunch', 'coffee']],
  ['date-night', ['date', 'anniversary']],
  ['evening', ['dinner', 'evening', 'drinks']],
  ['daytime', ['casual', 'day', 'weekend', 'errands']],
];

function parseMoney(text) {
  // ₹5,000 / 4,500 / 5k / 5 thousand / plain 5000
  const raw = String(text || '').toLowerCase();
  const grouped = raw.match(/[₹]?\s?(\d{1,3}(?:,\d{2,3})+)/);
  if (grouped) return parseInt(grouped[1].replace(/,/g, ''), 10);
  const cleaned = raw.replace(/[₹]/g, ' ');
  const k = cleaned.match(/(\d+(?:\.\d+)?)\s*(k|thousand)\b/);
  if (k) return Math.round(parseFloat(k[1]) * 1000);
  const plain = cleaned.match(/\b(\d{3,6})\b/);
  if (plain) {
    const n = parseInt(plain[1], 10);
    if (n >= 300 && n <= 500000) return n;
  }
  return null;
}

const WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3 };

function parseDays(text, now) {
  const t = text.toLowerCase();
  if (/\btonight\b|\btoday\b/.test(t)) return 0;
  if (/\btomorrow\b/.test(t)) return 1;
  if (/\bweekend\b/.test(t)) {
    // days until the coming Saturday
    const d = now.getDay(); // 0 Sun .. 6 Sat
    return (6 - d + 7) % 7 || 7;
  }
  const m = t.match(/in\s+(\d+)\s*(day|days|din)\b/) || t.match(/(\d+)\s*(day|days)\s*(from now|later)?/);
  if (m) return parseInt(m[1], 10);
  const wm = t.match(/in\s+(one|two|three|four|five|six|seven|eight|nine|ten|couple|few)\s+(?:of\s+)?days?\b/);
  if (wm) return WORD_NUM[wm[1]] ?? null;
  if (/next week/.test(t)) return 7;
  if (/this week/.test(t)) return 4;
  return null;
}

export function parseBrief(text, now = new Date()) {
  const t = ` ${String(text || '').toLowerCase()} `;
  const brief = {
    occasion: null,
    budget: parseMoney(text),
    daysAway: parseDays(text, now),
    gender: null,
    size: null,
    style: [],
    needs: 'outfit',
    colour: null,
    raw: String(text || '').trim(),
  };

  for (const [occ, words] of OCCASION_WORDS) {
    if (words.some((w) => t.includes(w))) { brief.occasion = occ; break; }
  }
  if (!brief.occasion) brief.occasion = 'evening';

  if (/\bhusband\b|\bboyfriend\b|\bbrother\b|\bfather\b|\bmen'?s\b|\bhim\b|\bhis\b|\bguy\b/.test(t)) brief.gender = 'men';
  else if (/\bwife\b|\bgirlfriend\b|\bsister\b|\bmother\b|\bmom\b|\bwomen'?s\b|\bher\b|\bherself\b|\bmyself\b|\bme\b/.test(t)) brief.gender = 'women';

  const size = t.match(/\bsize\s*(xxs|xs|s|m|l|xl|xxl|\d{2})\b/) || t.match(/\b(xxs|xs|xl|xxl)\b/);
  if (size) brief.size = size[1].toUpperCase();

  const colours = ['maroon', 'red', 'green', 'emerald', 'blue', 'indigo', 'black', 'white', 'ivory', 'gold', 'silver', 'olive', 'navy', 'pink', 'fuchsia', 'tan', 'beige', 'cream', 'champagne', 'charcoal'];
  const c = colours.find((x) => t.includes(x));
  if (c) brief.colour = c;

  if (/\bjust (a )?(top|kurta|shirt|dress|saree)\b|\bonly (a )?(top|kurta|shirt|dress|saree)\b/.test(t)) brief.needs = 'single';

  brief.style = STYLE_WORDS[brief.occasion] || ['evening'];
  return brief;
}

// What the model is asked to return. Kept identical to the shape the rules produce.
export const BRIEF_SCHEMA = `{
  "occasion": "one of: diwali, wedding, festive, party, office, brunch, date-night, evening, daytime",
  "budget": number in rupees or null,
  "daysAway": integer days from today or null,
  "gender": "women" or "men",
  "size": "a size from the catalogue or null",
  "style": ["2-4 style tags"],
  "colour": "a colour word or null",
  "notes": "one short sentence on what the shopper wants"
}`;

export const BRIEF_SYSTEM = `You convert a shopper's one-line request into a JSON brief for a fashion stylist.
Return only JSON matching this shape, no prose and no code fences:
${BRIEF_SCHEMA}
Rules: budget is rupees (5k means 5000). daysAway counts from today. If the shopper does not say who the outfit is for, use "women". If a field is not stated, use null rather than guessing a number.`;
