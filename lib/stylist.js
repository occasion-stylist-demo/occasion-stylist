// The deterministic half of the stylist: filter, pick, then check.
// The model (or the rules below, when there is no key) proposes the outfit.
// Every claim the app makes about price, stock and delivery is computed here
// from the catalogue, never taken from the model's reply.

import { CATALOG, SLOTS, deliveryDate } from './catalog.js';

const GARMENT = ['saree', 'kurta-set', 'dress', 'kurta', 'shirt', 'top', 'bottom'];

const FORMALITY_TARGET = {
  wedding: 5, diwali: 4, festive: 4, party: 4, 'date-night': 4, evening: 4,
  office: 3, traditional: 4, brunch: 2, daytime: 2,
};

export function slotFor(category) {
  const s = SLOTS.find((sl) => sl.categories.includes(category));
  return s ? s.key : 'accent';
}

function inStock(item, size) {
  if (!size) return Object.entries(item.sizes).filter(([, qty]) => qty > 0);
  const wanted = String(size).toUpperCase();
  const hit = Object.entries(item.sizes).find(([s, qty]) => s.toUpperCase() === wanted && qty > 0);
  return hit ? [hit] : [];
}

export function pickSize(item, brief) {
  if (brief.size) {
    const exact = Object.entries(item.sizes).find(([s, q]) => s.toUpperCase() === String(brief.size).toUpperCase() && q > 0);
    if (exact) return exact[0];
  }
  if (item.sizes.free) return 'Free size';
  const stock = Object.entries(item.sizes).filter(([, q]) => q > 0).sort((a, b) => b[1] - a[1]);
  return stock.length ? stock[0][0] : null;
}

// A stated size only filters the pieces it applies to: a kurta size never rules out a shoe.
export function eligible(item, brief, daysAway) {
  if (brief.gender && item.gender !== brief.gender) return false;
  if (daysAway !== null && daysAway !== undefined && item.deliveryDays > daysAway) return false;
  if (brief.size && GARMENT.includes(item.category) && !inStock(item, brief.size).length && !item.sizes.free) return false;
  return true;
}

function score(item, brief) {
  const styleHits = brief.style.filter((s) => item.styles.includes(s)).length;
  const target = FORMALITY_TARGET[brief.occasion] ?? 3;
  const formalityFit = 2 - Math.abs(item.formality - target);
  const colourHit = brief.colour && item.colour.toLowerCase().includes(brief.colour) ? 2.5 : 0;
  return styleHits * 2 + formalityFit + colourHit + (item.rating - 4) * 1.5;
}

export function pool(brief, daysAway) {
  return CATALOG
    .filter((i) => eligible(i, brief, daysAway))
    .map((i) => ({ item: i, score: score(i, brief) }))
    .sort((a, b) => b.score - a.score || a.item.price - b.item.price)
    .map((x) => x.item);
}

function candidates(slot, brief, daysAway) {
  const byId = new Map(pool(brief, daysAway).map((i) => [i.id, i]));
  return CATALOG
    .filter((i) => slot.categories.includes(i.category) && byId.has(i.id))
    .map((i) => ({ item: i, score: score(i, brief) }))
    .sort((a, b) => b.score - a.score || a.item.price - b.item.price);
}

function whyFor(item, brief, slot) {
  const bits = [];
  if (brief.style.some((s) => item.styles.includes(s))) bits.push(`reads ${brief.occasion.replace('-', ' ')}`);
  if (brief.colour && item.colour.toLowerCase().includes(brief.colour)) bits.push(`in ${item.colour.toLowerCase()}`);
  if (item.formality >= 4) bits.push('formal enough for the room');
  if (slot.key === 'shoes') bits.push('you can stand in these all evening');
  if (slot.key === 'accent') bits.push('finishes the look without crowding it');
  if (!bits.length) bits.push(`${item.fabric}, ${item.colour.toLowerCase()}`);
  return bits.slice(0, 2).join(', ');
}

export function totalOf(picks) {
  return picks.reduce((sum, p) => sum + p.item.price, 0);
}

// Keep a set of picks inside the budget, in order of what we are willing to lose:
// a cheaper accent, cheaper shoes, no accent, no layer, then a cheaper main piece.
export function enforceBudget(picks, brief, daysAway) {
  if (!brief.budget) return picks;
  const cheapestSwap = (slotKey) => {
    const pick = picks.find((p) => p.slot === slotKey);
    if (!pick) return false;
    const list = candidates(SLOTS.find((sl) => sl.key === slotKey), brief, daysAway).map((c) => c.item);
    const cheaper = list.filter((i) => i.price < pick.item.price);
    if (!cheaper.length) return false;
    // Keep the best-scoring piece that still lands the outfit inside budget, not the cheapest one.
    const fits = cheaper.filter((i) => totalOf(picks) - pick.item.price + i.price <= brief.budget);
    const target = fits[0] || cheaper.sort((a, b) => a.price - b.price)[0];
    pick.item = target;
    pick.size = pickSize(target, brief);
    pick.why = whyFor(target, brief, SLOTS.find((sl) => sl.key === slotKey));
    return true;
  };
  const dropSlot = (slotKey) => {
    const i = picks.findIndex((p) => p.slot === slotKey);
    if (i === -1) return false;
    picks.splice(i, 1);
    return true;
  };
  const fitsWithout = (slotKey) => {
    const pick = picks.find((p) => p.slot === slotKey);
    return pick ? totalOf(picks) - pick.item.price <= brief.budget : false;
  };
  const steps = [
    () => cheapestSwap('accent'),
    () => cheapestSwap('shoes'),
    // only give up a piece outright when that alone is enough
    () => (fitsWithout('accent') ? dropSlot('accent') : false),
    () => (fitsWithout('layer') ? dropSlot('layer') : false),
    () => cheapestSwap('bottom'),
    () => dropSlot('accent'),
    () => dropSlot('layer'),
  ];
  let guard = 0;
  while (totalOf(picks) > brief.budget && guard < 12) {
    guard += 1;
    let moved = false;
    for (const step of steps) {
      if (totalOf(picks) <= brief.budget) break;
      if (step()) { moved = true; break; }
    }
    if (!moved) break;
  }
  return picks;
}

// Build the outfit with rules alone. Also the repair path when a model's picks fail checks.
export function ruleOutfit(briefIn, { daysAway } = {}) {
  const brief = { ...briefIn, gender: briefIn.gender || 'women' };
  let days = daysAway === undefined ? brief.daysAway : daysAway;
  let relaxed = false;
  if (days !== null && days !== undefined) {
    const anyInTime = CATALOG.some((i) => i.gender === brief.gender && i.deliveryDays <= days);
    if (!anyInTime) { relaxed = true; days = null; }
  }
  const picks = [];
  const wantLayer = (FORMALITY_TARGET[brief.occasion] ?? 3) >= 4 && brief.gender === 'men';

  for (const slot of SLOTS) {
    if (slot.key === 'layer' && !wantLayer) continue;
    const list = candidates(slot, brief, days);
    if (!list.length) continue;
    const chosen = list[0].item;
    picks.push({ slot: slot.key, slotLabel: slot.label, item: chosen, size: pickSize(chosen, brief), why: whyFor(chosen, brief, slot) });
  }

  enforceBudget(picks, brief, days);
  return { picks, total: totalOf(picks), source: 'rules', relaxed, daysUsed: days };
}

// Verify any set of picks against the catalogue and return the trusted outfit.
export function verify(rawPicks, brief, { daysAway } = {}) {
  const days = daysAway === undefined ? brief.daysAway : daysAway;
  const picks = [];
  const rejected = [];
  for (const p of rawPicks) {
    const id = p.id || p.item?.id;
    const item = CATALOG.find((i) => i.id === id);
    if (!item) { rejected.push({ id, reason: 'not in the catalogue' }); continue; }
    if (brief.gender && item.gender !== brief.gender) { rejected.push({ id, reason: `is ${item.gender}'s, the brief is ${brief.gender}'s` }); continue; }
    if (days !== null && days !== undefined && item.deliveryDays > days) { rejected.push({ id, reason: `arrives in ${item.deliveryDays} days, the brief allows ${days}` }); continue; }
    const size = pickSize(item, brief);
    if (!size) { rejected.push({ id, reason: `no stock in ${brief.size}` }); continue; }
    const slot = SLOTS.find((s) => s.key === (p.slot || slotFor(item.category))) || SLOTS[0];
    if (picks.some((x) => x.slot === slot.key)) { rejected.push({ id, reason: `${slot.label} already filled` }); continue; }
    picks.push({ slot: slot.key, slotLabel: slot.label, item, size, why: String(p.why || '').slice(0, 160) || whyFor(item, brief, slot) });
  }
  return { picks, rejected };
}

// Fill any empty slot in a verified outfit from the rules, so a partial model answer still lands.
export function fillGaps(picks, brief, daysAway) {
  const have = new Set(picks.map((p) => p.slot));
  const wantLayer = (FORMALITY_TARGET[brief.occasion] ?? 3) >= 4 && (brief.gender || 'women') === 'men';
  for (const slot of SLOTS) {
    if (have.has(slot.key)) continue;
    if (slot.key === 'layer' && !wantLayer) continue;
    const list = candidates(slot, brief, daysAway);
    if (!list.length) continue;
    const chosen = list[0].item;
    picks.push({ slot: slot.key, slotLabel: slot.label, item: chosen, size: pickSize(chosen, brief), why: whyFor(chosen, brief, slot) });
    have.add(slot.key);
  }
  return picks;
}

export function checks(picks, brief, { now = new Date(), daysAway, relaxed = false } = {}) {
  const days = daysAway === undefined ? brief.daysAway : daysAway;
  const total = totalOf(picks);
  const out = [];

  if (brief.budget) {
    out.push({
      key: 'budget',
      label: `Budget ₹${brief.budget.toLocaleString('en-IN')}`,
      status: total <= brief.budget ? 'pass' : 'fail',
      detail: total <= brief.budget
        ? `₹${total.toLocaleString('en-IN')} total, ₹${(brief.budget - total).toLocaleString('en-IN')} left`
        : `₹${(total - brief.budget).toLocaleString('en-IN')} over budget`,
    });
  } else {
    out.push({ key: 'budget', label: 'Budget', status: 'info', detail: `none given, ₹${total.toLocaleString('en-IN')} total` });
  }

  if (days !== null && days !== undefined && !relaxed) {
    const late = picks.filter((p) => p.item.deliveryDays > days);
    const slowest = picks.length ? Math.max(...picks.map((p) => p.item.deliveryDays)) : null;
    out.push({
      key: 'delivery',
      label: `Needed in ${days} day${days === 1 ? '' : 's'}`,
      status: late.length ? 'fail' : 'pass',
      detail: late.length
        ? `${late.map((p) => p.item.name).join(', ')} arrives later than that`
        : `everything lands by ${deliveryDate(now, slowest).toDateString().slice(4, 10)}`,
    });
  } else if (relaxed) {
    out.push({ key: 'delivery', label: 'Delivery window', status: 'warn', detail: 'nothing in the catalogue lands inside that window, so these are the fastest options there are' });
  }

  if (brief.size) {
    const wrong = picks.filter((p) => GARMENT.includes(p.item.category) && p.size.toUpperCase() !== String(brief.size).toUpperCase() && p.size !== 'Free size');
    out.push({
      key: 'size',
      label: `Size ${brief.size}`,
      status: wrong.length ? 'warn' : 'pass',
      detail: wrong.length ? `no ${brief.size} left in ${wrong.map((p) => p.item.name).join(', ')}` : `every garment is in stock in ${brief.size}`,
    });
  } else {
    out.push({ key: 'size', label: 'Size', status: 'info', detail: 'none given, showing the best-stocked size' });
  }

  const has = (k) => picks.some((p) => p.slot === k);
  out.push({
    key: 'coverage',
    label: 'Complete look',
    status: has('bottom') && has('shoes') && has('accent') ? 'pass' : 'warn',
    detail: picks.map((p) => p.slotLabel).join(' + ') || 'nothing fits',
  });

  return { checks: out, total };
}
