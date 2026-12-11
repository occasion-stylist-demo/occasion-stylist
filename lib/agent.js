// The model layer. When SARVAM_API_KEY is set, Sarvam's chat model reads the
// shopper's sentence and proposes an outfit from a shortlist we hand it.
// The proposal is never trusted as-is: every pick is checked against the
// catalogue before the app shows a price, a size or a delivery date.

import { CHAT_MODEL, chatJSON, extractJSON, keyPresent } from './sarvam.js';
import { pool, verify, fillGaps, enforceBudget, ruleOutfit, totalOf, checks } from './stylist.js';
import { SLOTS } from './catalog.js';

const slotOrder = (p) => SLOTS.findIndex((s) => s.key === p.slot);
import { BRIEF_SYSTEM, BRIEF_SCHEMA, parseBrief } from './brief.js';

const PICK_SYSTEM = `You are a stylist for an Indian fashion store. A shopper has described an occasion in one line.
Choose a complete outfit from the shortlist you are given. Rules:
- Only use ids that appear in the shortlist. Never invent a product, a price, a size or a delivery date.
- Fill these slots where the shortlist allows: bottom (the main piece), shoes, accent. Add layer only if it helps.
- Respect the budget if one is given. Respect the delivery window if one is given.
- Prefer pieces whose style tags match the occasion, and pieces in the shopper's colour if they named one.
Return only JSON, no prose and no code fences:
{"headline": "under 10 words on the look", "picks": [{"id": "catalogue id", "slot": "bottom|layer|shoes|accent", "why": "under 12 words, concrete"}], "note": "one sentence the shopper would find useful"}`;

function shortlist(brief, days) {
  const items = pool(brief, days).slice(0, 26);
  return items
    .map((i) => `${i.id} | ${i.name} | ${i.category} | ₹${i.price} | ${i.colour} | sizes ${Object.entries(i.sizes).filter(([, q]) => q > 0).map(([s]) => s).join('/')} | ${i.styles.join(',')} | arrives ${i.deliveryDays}d | rating ${i.rating}`)
    .join('\n');
}

export function ruleResult(text, now = new Date()) {
  const brief = { ...parseBrief(text, now) };
  brief.gender = brief.gender || 'women';
  const outfit = ruleOutfit(brief, { daysAway: brief.daysAway });
  const { checks: list, total } = checks(outfit.picks, brief, { now, daysAway: outfit.daysUsed, relaxed: outfit.relaxed });
  return {
    brief,
    picks: outfit.picks,
    total,
    checks: list,
    headline: headlineFor(brief, outfit.picks),
    note: noteFor(brief, outfit),
    source: 'rules',
    model: null,
    rejected: [],
    daysUsed: outfit.daysUsed,
    relaxed: outfit.relaxed,
  };
}

function headlineFor(brief, picks) {
  const occ = brief.occasion.replace('-', ' ');
  if (!picks.length) return `Nothing in the catalogue suits a ${occ} right now`;
  return `${picks.length}-piece ${occ} look, ₹${totalOf(picks).toLocaleString('en-IN')}`;
}

function noteFor(brief, outfit) {
  if (outfit.relaxed) return 'Nothing arrives inside your window, so these are the fastest options in the catalogue.';
  if (brief.budget) {
    const left = brief.budget - totalOf(outfit.picks);
    return left >= 0 ? `Comes in ₹${left.toLocaleString('en-IN')} under budget.` : 'This is the closest I can get inside your budget.';
  }
  return 'Add a size and a budget and I will tighten this up.';
}

// Ask the model to read the sentence into a brief. Falls back to the rules parse.
async function briefWithModel(text, now) {
  const fallback = parseBrief(text, now);
  try {
    const { content } = await chatJSON({
      system: BRIEF_SYSTEM,
      user: `Today is ${now.toDateString()}. Shopper wrote: "${text}"`,
      maxTokens: 300,
      reasoningEffort: null,
      timeoutMs: 15000,
    });
    const parsed = extractJSON(content);
    if (!parsed) return { brief: fallback, usedModel: false };
    const brief = {
      ...fallback,
      occasion: parsed.occasion || fallback.occasion,
      budget: Number.isFinite(parsed.budget) ? parsed.budget : fallback.budget,
      daysAway: Number.isFinite(parsed.daysAway) ? parsed.daysAway : fallback.daysAway,
      gender: parsed.gender === 'men' ? 'men' : 'women',
      size: parsed.size || fallback.size,
      style: Array.isArray(parsed.style) && parsed.style.length ? parsed.style : fallback.style,
      colour: parsed.colour || fallback.colour,
      notes: parsed.notes || '',
    };
    return { brief, usedModel: true };
  } catch {
    return { brief: fallback, usedModel: false };
  }
}

export async function styleWithModel(text, now = new Date()) {
  if (!keyPresent()) return ruleResult(text, now);

  const { brief: parsedBrief, usedModel } = await briefWithModel(text, now);
  const brief = { ...parsedBrief, gender: parsedBrief.gender || 'women' };

  let days = brief.daysAway;
  let relaxed = false;
  if (days !== null && days !== undefined) {
    const anyInTime = pool(brief, days).length > 0;
    if (!anyInTime) { relaxed = true; days = null; }
  }

  const list = shortlist(brief, days);
  const userMsg = `Brief: ${JSON.stringify({ occasion: brief.occasion, budget: brief.budget, daysAway: days, gender: brief.gender, size: brief.size, colour: brief.colour, style: brief.style })}
Shortlist:
${list}`;

  let content = '';
  try {
    const res = await chatJSON({ system: PICK_SYSTEM, user: userMsg, maxTokens: 700, reasoningEffort: 'low', timeoutMs: 22000 });
    content = res.content;
  } catch (err) {
    const fallback = ruleResult(text, now);
    return { ...fallback, note: `${fallback.note} (The model call failed, so the rules picked this.)`, error: String(err.message || err).slice(0, 200) };
  }

  const parsed = extractJSON(content) || {};
  const rawPicks = Array.isArray(parsed.picks) ? parsed.picks : [];
  const { picks: verified, rejected } = verify(rawPicks, brief, { daysAway: days });
  const filled = fillGaps(verified, brief, days);
  enforceBudget(filled, brief, days);
  filled.sort((a, b) => slotOrder(a) - slotOrder(b));
  const { checks: list2, total } = checks(filled, brief, { now, daysAway: days, relaxed });

  return {
    brief,
    picks: filled,
    total,
    checks: list2,
    headline: String(parsed.headline || headlineFor(brief, filled)).slice(0, 90),
    note: String(parsed.note || noteFor(brief, { picks: filled, relaxed })).slice(0, 220),
    source: usedModel ? 'sarvam+rules' : 'rules',
    model: CHAT_MODEL,
    rejected,
    daysUsed: days,
    relaxed,
    rawModelPicks: rawPicks.length,
  };
}

export { CHAT_MODEL, BRIEF_SCHEMA };
