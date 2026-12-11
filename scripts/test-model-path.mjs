// Proves the model path without a real key: stub fetch to answer like Sarvam,
// then check that the server's verification does its job.
process.env.SARVAM_API_KEY = 'test_key_for_stub';

const realFetch = globalThis.fetch;
let calls = 0;

globalThis.fetch = async (url, opts = {}) => {
  calls += 1;
  const u = String(url);
  const reply = (obj) => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });

  if (u.includes('/v2/chat/completions')) {
    const body = JSON.parse(opts.body);
    const sys = body.messages[0].content;
    if (sys.includes('JSON brief')) {
      return reply({ choices: [{ message: { content: '{"occasion":"diwali","budget":5000,"daysAway":3,"gender":"women","size":"M","style":["diwali","festive"],"colour":null,"notes":"festive dinner"}' } }] });
    }
    // Deliberately bad model answer: one invented id, one men's shoe, one over-budget saree.
    return reply({ choices: [{ message: { content: 'Here you go:\n```json\n' + JSON.stringify({
      headline: 'Festive but honest',
      picks: [
        { id: 'an-101', slot: 'bottom', why: 'the obvious festive choice' },
        { id: 'an-999', slot: 'shoes', why: 'invented product' },
        { id: 'an-303', slot: 'shoes', why: "men's mojari" },
        { id: 'an-401', slot: 'accent', why: 'kundan set' },
      ],
      note: 'Swap the sandals if you want to dance.',
    }) + '\n```' } }] });
  }
  return realFetch(url, opts);
};

const { styleWithModel } = await import('../lib/agent.js');
const out = await styleWithModel('Diwali dinner, budget 5k, in three days', new Date('2026-12-11T10:00:00+05:30'));

console.log('model calls:', calls);
console.log('source:', out.source);
console.log('headline:', out.headline);
console.log('picks:', out.picks.map((p) => `${p.slot}:${p.item.name} ₹${p.item.price}`));
console.log('rejected:', out.rejected);
console.log('total:', out.total, 'budget:', out.brief.budget);
console.log('checks:', out.checks.map((c) => `${c.status}:${c.label}`));

const fail = [];
if (out.source !== 'sarvam+rules') fail.push('did not report the model path');
if (!out.rejected.some((r) => r.id === 'an-999')) fail.push('invented id was not rejected');
if (!out.rejected.some((r) => r.id === 'an-303')) fail.push("men's shoe was not rejected");
if (out.total > out.brief.budget) fail.push('over budget');
if (!out.picks.some((p) => p.slot === 'shoes')) fail.push('shoes slot not filled');
if (!out.picks.every((p) => p.item.deliveryDays <= 3)) fail.push('delivery window broken');

if (fail.length) { console.error('FAIL:', fail); process.exit(1); }
console.log('PASS: model picks verified, bogus ones rejected, outfit completed and inside budget');
