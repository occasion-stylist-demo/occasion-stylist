# Occasion Stylist: how it is built

A one-line request becomes a complete outfit, checked against price, stock, size and the day it lands.

> **As deployed, this build runs rules-only.** No Sarvam key is set on the live instance, so `lib/stylist.js` does the picking and the page shows "demo mode, no key". The model layer below is written and tested against a stubbed Sarvam response; a live Sarvam call from the deployment has not been verified yet.

```
browser  ──text or voice──▶  server (Node)  ──brief──▶  Sarvam chat model
   ▲                             │                          │
   │                             │  ◀──── picks + reasons ──┘
   │                             ▼
   └──── verified outfit ──  catalogue + checks
```

Three layers, each with one job.

## 1. The page (`public/`)

Plain HTML, CSS and JavaScript, no build step. It sends the sentence and draws whatever the server returns. It holds no styling logic, so the numbers on screen are the numbers the server checked.

- **Voice in:** the mic button records a clip and posts it to `/api/transcribe`.
- **Shared links:** `/?q=Diwali dinner, budget 5k` runs the query on load, which is handy for sending someone a specific example.

## 2. The server (`lib/app.js`, `server.js`, `api/index.js`)

The same handler runs locally, on Render, and as a Vercel function. It owns three things.

- **The catalogue** (`lib/catalog.js`): 24 simulated pieces with price, per-size stock, style tags, formality and a delivery estimate in days. This is the only source of truth for anything the app claims.
- **The brief** (`lib/brief.js`): turns the sentence into `{occasion, budget, daysAway, gender, size, style, colour}`. Rules do this first, so the app works with no key at all.
- **The checks** (`lib/stylist.js`): verifies every pick, repairs the budget, fills empty slots, and produces the pass/warn/fail list.

## 3. The model (Sarvam)

The table below is the intended wiring, and what the code calls when `SARVAM_API_KEY` is set.

| What | Model | Where |
| --- | --- | --- |
| Read the sentence into a brief | `sarvam-105b` | `POST /v2/chat/completions` |
| Choose the outfit from a shortlist | `sarvam-105b` | same endpoint, second call |
| Voice in, Hinglish and code-mixed | `saaras:v4`, `mode: codemix` | `POST /speech-to-text` |
| Read the look back out loud (optional) | `bulbul:v2` | `POST /text-to-speech` |

Chat is OpenAI-compatible, so the call is a normal `messages` array with `api-subscription-key` as the header. Reasoning is set to `low`: picking four items from a shortlist does not need deep thinking, and it keeps the reply fast.

The key lives in an environment variable on the server. It is never sent to the browser.

## Why the model does not touch the price

This is the part worth talking through. The model is good at taste and bad at arithmetic, and it will happily invent a product. So it is given a shortlist and asked for ids, and then everything it says is checked:

1. **Existence.** An id not in the catalogue is refused and logged on the page under "How this was decided".
2. **Fit.** A men's shoe in a women's brief, or a piece that arrives after the deadline, is refused the same way.
3. **Stock.** The size is chosen from what is actually in stock, not from what the model said.
4. **Budget.** If the picks total over budget, the server repairs it in a fixed order: a cheaper accent, cheaper shoes, dropping the accent only if that alone is enough, then a cheaper main piece.
5. **Gaps.** Any slot the model left empty is filled from the rules, so a partial answer still lands as a full outfit.

Every price, size and date on screen is recomputed on the server after that. The model contributes judgement: what suits a Diwali dinner, what pairs with what, and the one line of copy.

## Demo mode

With no key set, the rules in `lib/stylist.js` do the picking instead and the page says "demo mode, no key" in the corner. Same checks, same layout, less taste. That is deliberate: the demo can never be a blank page on stage, and it is obvious which mode you are in.

## What is real and what is not

- **Real and running on every request:** the verification, the budget repair, the delivery maths.
- **Written, tested against a stub, not yet run against Sarvam:** the two chat calls and the speech calls. Endpoint paths, model ids and the `api-subscription-key` header were checked against Sarvam's current docs, but as deployed the app has no key and makes no Sarvam request.
- **Simulated:** the catalogue, the stock, the delivery estimates. There is no merchant, no cart and no order. Nothing is charged and nothing ships.
- **Not built yet:** a real catalogue API, brand size charts, returns data, streaming replies, and an eval set of, say, fifty briefs to measure how often the outfit is actually wearable.

## Files

```
public/          the page: index.html, app.js, style.css
lib/catalog.js   the simulated catalogue
lib/brief.js     sentence -> structured brief (rules + model prompt)
lib/stylist.js   filtering, scoring, verification, budget repair, checks
lib/agent.js     the two model calls and the merge with the rules
lib/app.js       the /api routes
server.js        local server and any host that runs npm start
api/index.js     the same handler as a Vercel function
scripts/         a test that stubs Sarvam to prove the model path
```
