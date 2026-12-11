// Runs the real server with Sarvam stubbed, so the model-mode UI can be looked at
// (and screenshotted) without a key. Never used in production.
process.env.SARVAM_API_KEY = 'stub_key_for_preview';
const realFetch = globalThis.fetch;

globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  const reply = (obj) => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });
  if (u.includes('/v2/chat/completions')) {
    const body = JSON.parse(opts.body);
    if (body.messages[0].content.includes('JSON brief')) {
      return reply({ choices: [{ message: { content: '{"occasion":"diwali","budget":5000,"daysAway":3,"gender":"women","size":"M","style":["diwali","festive"],"colour":null,"notes":"festive dinner"}' } }] });
    }
    return reply({ choices: [{ message: { content: JSON.stringify({
      headline: 'Festive, and it all lands by Sunday',
      picks: [
        { id: 'an-101', slot: 'bottom', why: 'zari border reads festive without shouting' },
        { id: 'an-999', slot: 'shoes', why: 'invented product, should be refused' },
        { id: 'an-303', slot: 'shoes', why: "men's mojari, wrong brief" },
        { id: 'an-401', slot: 'accent', why: 'kundan set finishes the neckline' },
      ],
      note: 'Block heels instead of the flats if you will be standing for the aarti.',
    }) } }] });
  }
  return realFetch(url, opts);
};

await import('../server.js');
